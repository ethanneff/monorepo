/* eslint-disable @typescript-eslint/no-deprecated -- Firebase prefers installation IDs over tokens now, but they need a native opt-in and tokens still work. */
import {
  deleteToken,
  getMessaging,
  getToken,
  onTokenRefresh,
} from '@react-native-firebase/messaging';
import { createMMKV } from 'react-native-mmkv';
import { type PushProvider } from '../types';
import { withTimeout } from '../withTimeout';
import {
  createPermissionRequest,
  hasNotificationPermission,
} from './notificationPermission';

type Options = {
  removeToken: (token: string) => Promise<void>;
  saveToken: (token: string) => Promise<void>;
};

const TIMEOUT = 10_000;
const RETRY_DELAY = 30_000;

/** The token saved for a user, and whether it is stale and must be deleted. */
const TOKEN = 'token';
const STALE = 'stale';

/**
Links this phone's push token to the signed-in user. A token left behind by
the last user is always deleted before a new one is saved, and both survive
a restart and retry until they succeed.
*/
export const messaging = ({
  removeToken,
  saveToken,
}: Options): PushProvider => {
  const storage = createMMKV({ id: 'push' });
  const askPermission = createPermissionRequest('default', 'General');
  let isSignedIn = false;
  let retryTimer: null | ReturnType<typeof setTimeout> = null;
  let stopRefresh: (() => void) | null = null;
  let queue = Promise.resolve();

  const deleteStaleToken = async () => {
    if (storage.getString(STALE) === undefined) return;
    await withTimeout(deleteToken(getMessaging()), TIMEOUT, 'Deleting token');
    storage.remove(STALE);
    storage.remove(TOKEN);
  };

  const saveCurrentToken = async () => {
    if (!isSignedIn || !(await hasNotificationPermission())) return;
    const token = await withTimeout(
      getToken(getMessaging()),
      TIMEOUT,
      'Getting token',
    );
    // Stored first, so a save that times out but lands is still cleaned up.
    storage.set(TOKEN, token);
    await withTimeout(saveToken(token), TIMEOUT, 'Saving token');
    stopRefresh ??= onTokenRefresh(getMessaging(), () => {
      void syncQuietly();
    });
  };

  const cancelRetry = () => {
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = null;
  };

  const scheduleRetry = () => {
    cancelRetry();
    retryTimer = setTimeout(() => {
      void syncQuietly();
    }, RETRY_DELAY);
  };

  const sync = async () => {
    const previous = queue;
    const next = async () => {
      await previous;
      cancelRetry();
      try {
        await deleteStaleToken();
        await saveCurrentToken();
      } catch (error) {
        scheduleRetry();
        throw error;
      }
    };
    const result = next();
    queue = ignoreFailure(result);
    await result;
  };

  const syncQuietly = () => ignoreFailure(sync());

  const signOut = () => {
    isSignedIn = false;
    stopRefresh?.();
    stopRefresh = null;
    if (storage.getString(TOKEN) !== undefined) storage.set(STALE, 'true');
  };

  return {
    identify: async () => {
      isSignedIn = true;
      await sync();
    },
    register: async () => {
      const isGranted = await askPermission();
      if (!isGranted) return 'denied';
      await sync();
      return 'granted';
    },
    reset: async () => {
      signOut();
      await sync();
    },
    unregister: async () => {
      const token = storage.getString(TOKEN);
      signOut();
      // Deleting the token is what stops pushes. This only tidies the server.
      if (token !== undefined) void ignoreFailure(removeToken(token));
      await sync();
    },
  };
};

const ignoreFailure = async (action: Promise<void>) => {
  try {
    await action;
  } catch {
    // Reported by whoever started it, or retried later.
  }
};
/* eslint-enable @typescript-eslint/no-deprecated */
