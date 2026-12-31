import {
  createClient,
  isAuthRetryableFetchError,
  type SupabaseClient,
  type User as SupabaseUser,
} from '@supabase/supabase-js';
import { AppState } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { AccessDeniedError } from '../errors';
import { type AuthProvider, type EmailProvider, type User } from '../types';
import { wipe } from '../wipe';

type Options = {
  /** Sent with every request, such as the app's version. */
  headers?: Record<string, string>;
  key: string;
  url: string;
};

const SESSION_KEY = 'session';

/** Long enough for a slow connection, and short enough to try again. */
const LIMIT_MS = 30_000;

/** Reads all of the answer, so whoever asked never waits for the rest of it. */
const ask: typeof fetch = async (input, init) => {
  const answer = await fetch(input, init);
  const { headers, status, statusText } = answer;
  // Everything our apps ask Supabase for is text. A 204 may have no body at all.
  const body = (await answer.text()) || null;
  return new Response(body, { headers, status, statusText });
};

/**
Ends a request whose answer isn't complete in time. Android waits without a
limit, and every later request would wait behind it.
*/
const fetchInTime: typeof fetch = async (input, init) => {
  const limit = new AbortController();
  const caller = init?.signal;
  const timers: ReturnType<typeof setTimeout>[] = [];
  const stop = () => {
    limit.abort();
  };

  caller?.addEventListener('abort', stop);

  const late = new Promise<never>((_resolve, reject) => {
    timers.push(
      setTimeout(() => {
        stop();
        reject(new TypeError('Network request timed out'));
      }, LIMIT_MS),
    );
  });

  try {
    return await Promise.race([
      ask(input, { ...init, signal: limit.signal }),
      late,
    ]);
  } finally {
    for (const timer of timers) clearTimeout(timer);
    caller?.removeEventListener('abort', stop);
  }
};

const createStorage = () => {
  const storage = createMMKV({ id: 'supabase-auth' });
  return {
    getItem: (name: string) => storage.getString(name) ?? null,
    removeItem: (name: string) => {
      storage.remove(name);
      // It holds the person's email address and the keys to their account.
      if (name === SESSION_KEY) wipe(storage);
    },
    setItem: (name: string, value: string) => {
      storage.set(name, value);
    },
  };
};

/** Creates the client an app shares between `services.ts` and its queries. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Supabase's own default until an app passes its generated types
export const createSupabase = <Database = any>({
  headers = {},
  key,
  url,
}: Options): SupabaseClient<Database> => {
  const client = createClient<Database>(url, key, {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: false,
      persistSession: true,
      storage: createStorage(),
      storageKey: SESSION_KEY,
    },
    global: { fetch: fetchInTime, headers },
  });

  AppState.addEventListener('change', (state) => {
    void (state === 'active'
      ? client.auth.startAutoRefresh()
      : client.auth.stopAutoRefresh());
  });

  return client;
};

type InvokeOptions = Parameters<SupabaseClient['functions']['invoke']>[1];

const invoke = async (
  client: SupabaseClient,
  name: string,
  options?: InvokeOptions,
) => {
  const result = await client.functions.invoke(name, options);
  const error = result.error as Error | null;
  if (error) throw error;
};

const toUser = ({ email, id }: SupabaseUser): User => ({ email, id });

/** Supabase reports no user when it starts offline, though the session remains. */
const getStoredUser = () => {
  const session = createStorage().getItem(SESSION_KEY);
  if (session === null) return null;
  const { user } = JSON.parse(session) as { user?: SupabaseUser };
  return user ? toUser(user) : null;
};

const callDatabase = async (
  client: SupabaseClient,
  name: string,
  input: Record<string, string>,
) => {
  const result = await client.rpc(name, input);
  // Database errors are plain objects, which would be reported unreadably.
  if (result.error) {
    throw new Error(result.error.message, { cause: result.error });
  }
  return result.data as unknown;
};

type Code = { app: string; code: string; email: string };

/**
A wrong code may be the fixed one of the account that app stores review with.
Only the server knows that address and code. See the function `demo-sign-in`.
*/
const checkCode = async (
  { auth, functions }: SupabaseClient,
  { app, code, email }: Code,
) => {
  const answer = await auth.verifyOtp({ email, token: code, type: 'email' });
  if (answer.error?.code !== 'otp_expired') return answer;

  const demo = await functions.invoke<{ token?: string }>('demo-sign-in', {
    body: { app, code, email },
  });
  const token = demo.data?.token;
  return token ? auth.verifyOtp({ token_hash: token, type: 'email' }) : answer;
};

/** One login works in every app, but each app grants its own access. */
export const supabaseAuth = (
  client: SupabaseClient,
  app: string,
): AuthProvider => {
  const listeners = new Set<(user: null | User) => void>();
  let isJoining = false;

  const signOut = async () => {
    const { error } = await client.auth.signOut({ scope: 'local' });
    // Without a network the session on this phone is still removed.
    if (error && !isAuthRetryableFetchError(error)) throw error;
  };

  const join = async () => {
    try {
      const isAllowed = await callDatabase(client, 'join_app', { app_id: app });
      if (isAllowed !== true) throw new AccessDeniedError();
    } catch (error) {
      await signOut();
      throw error;
    }
  };

  /** Signs out a saved session whose access was revoked or deleted elsewhere. */
  const checkAccess = async () => {
    try {
      const hasAccess = await callDatabase(client, 'has_app_access', {
        app_id: app,
      });
      if (hasAccess === false && !isJoining) await signOut();
    } catch {
      // Offline. The database still refuses anyone without access.
    }
  };

  return {
    deleteAccount: async () => {
      await invoke(client, 'delete-account', { body: { app } });
      await signOut();
    },
    onChange: (listener) => {
      listeners.add(listener);
      const { data } = client.auth.onAuthStateChange((event, session) => {
        // `verifyCode` reports the user once this app lets them in.
        if (session && isJoining) return;
        // Supabase can deadlock when a listener runs inside its own callback.
        setTimeout(() => {
          if (session) listener(toUser(session.user));
          else listener(event === 'SIGNED_OUT' ? null : getStoredUser());
          if (session && event === 'INITIAL_SESSION') void checkAccess();
        }, 0);
      });
      return () => {
        listeners.delete(listener);
        data.subscription.unsubscribe();
      };
    },
    sendCode: async (email) => {
      const { error } = await client.auth.signInWithOtp({ email });
      if (error) throw error;
    },
    signOut,
    verifyCode: async (email, code) => {
      isJoining = true;
      try {
        const { data, error } = await checkCode(client, { app, code, email });
        if (error) throw error;
        if (!data.user) throw new Error('Supabase returned no user');
        await join();
        const user = toUser(data.user);
        for (const listener of listeners) listener(user);
        return user;
      } finally {
        isJoining = false;
      }
    },
  };
};

/** Email goes through a server function, because its key must stay secret. */
export const supabaseEmail = (
  client: SupabaseClient,
  app: string,
): EmailProvider => ({
  send: async (template) => {
    await invoke(client, 'send-email', { body: { app, template } });
  },
});

/** Links this phone to the signed-in user. See the push token migration. */
export const supabasePushTokens = (client: SupabaseClient, app: string) => ({
  removeToken: async (token: string) => {
    await callDatabase(client, 'remove_push_token', { old_token: token });
  },
  saveToken: async (token: string) => {
    await callDatabase(client, 'save_push_token', {
      app_id: app,
      new_token: token,
    });
  },
});
