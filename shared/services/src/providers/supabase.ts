import {
  createClient,
  type SupabaseClient,
  type User as SupabaseUser,
} from '@supabase/supabase-js';
import { AppState } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import { type AuthProvider, type EmailProvider, type User } from '../types';

type Options = { key: string; url: string };

const createStorage = () => {
  const storage = createMMKV({ id: 'supabase-auth' });
  return {
    getItem: (name: string) => storage.getString(name) ?? null,
    removeItem: (name: string) => {
      storage.remove(name);
    },
    setItem: (name: string, value: string) => {
      storage.set(name, value);
    },
  };
};

/** Creates the client an app shares between `services.ts` and its queries. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Supabase's own default until an app passes its generated types
export const createSupabase = <Database = any>({
  key,
  url,
}: Options): SupabaseClient<Database> => {
  const client = createClient<Database>(url, key, {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: false,
      persistSession: true,
      storage: createStorage(),
    },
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

export const supabaseAuth = (client: SupabaseClient): AuthProvider => {
  const signOut = async () => {
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw error;
  };

  return {
    deleteAccount: async () => {
      await invoke(client, 'delete-account');
      await signOut();
    },
    onChange: (listener) => {
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        // Supabase can deadlock when a listener runs inside its own callback.
        setTimeout(() => {
          listener(session ? toUser(session.user) : null);
        }, 0);
      });
      return () => {
        data.subscription.unsubscribe();
      };
    },
    sendCode: async (email) => {
      const { error } = await client.auth.signInWithOtp({ email });
      if (error) throw error;
    },
    signOut,
    verifyCode: async (email, code) => {
      const { data, error } = await client.auth.verifyOtp({
        email,
        token: code,
        type: 'email',
      });
      if (error) throw error;
      if (!data.user) throw new Error('Supabase returned no user');
      return toUser(data.user);
    },
  };
};

/** Email goes through a server function, because its key must stay secret. */
export const supabaseEmail = (client: SupabaseClient): EmailProvider => ({
  send: async (template) => {
    await invoke(client, 'send-email', { body: { template } });
  },
});

/** Links this phone to the signed-in user. See the push token migration. */
export const supabasePushTokens = (client: SupabaseClient) => {
  const call = async (name: string, input: Record<string, string>) => {
    const { error } = await client.rpc(name, input);
    if (error) throw error;
  };

  return {
    removeToken: (token: string) =>
      call('remove_push_token', { old_token: token }),
    saveToken: (token: string) => call('save_push_token', { new_token: token }),
  };
};
