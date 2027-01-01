import PostHog, { PostHogPersistedProperty } from 'posthog-react-native';
import { createMMKV } from 'react-native-mmkv';
import { type AnalyticsProvider } from '../types';

type Options = {
  /**
  Keeps what PostHog saves where `forget` can remove it, also in a launch that
  never starts PostHog. Turning it on gives everyone a new anonymous ID.
  */
  canForget?: boolean;
  host?: string;
  key: string;
};

const createStorage = () => {
  const storage = createMMKV({ id: 'posthog' });
  return {
    clear: () => {
      storage.clearAll();
    },
    getItem: (name: string) => storage.getString(name) ?? null,
    removeItem: (name: string) => {
      storage.remove(name);
    },
    setItem: (name: string, value: string) => {
      storage.set(name, value);
    },
  };
};

export const posthog = ({
  canForget = false,
  host,
  key,
}: Options): AnalyticsProvider => {
  const customStorage = canForget ? createStorage() : undefined;
  let client: null | PostHog = null;
  const state: {
    /** Left out until the app says, which counts as on. */
    isEnabled?: boolean;
    isStarted: boolean;
    /** Left out until the app says who is signed in. */
    userId?: null | string;
  } = { isStarted: false };

  const applyUser = async () => {
    const { userId } = state;
    if (!client || userId === undefined) return;
    if (userId !== null) {
      client.identify(userId);
      return;
    }
    await client.ready();
    // Nobody was signed in, so keep the same anonymous ID.
    if (client.getDistinctId() === client.getAnonymousId()) return;
    // Signing out must not turn tracking back on or look like a new install.
    client.reset([
      PostHogPersistedProperty.OptedOut,
      PostHogPersistedProperty.InstalledAppBuild,
      PostHogPersistedProperty.InstalledAppVersion,
      PostHogPersistedProperty.DeviceId,
    ]);
  };

  /** A new client contacts PostHog, so nobody who opted out gets one. */
  const open = async () => {
    if (!state.isStarted || state.isEnabled === false) return;
    client = new PostHog(key, {
      captureAppLifecycleEvents: true,
      ...(customStorage && { customStorage }),
      // No app uses flags. These stop asking for them on sign-in and at launch.
      disableRemoteFeatureFlags: true,
      host,
      preloadFeatureFlags: false,
    });
    if (state.isEnabled) await client.optIn();
    await applyUser();
  };

  /** Without this, what was counted before a no would still go out after it. */
  const dropWaiting = () => {
    client?.setPersistedProperty(PostHogPersistedProperty.Queue, null);
  };

  return {
    forget: async () => {
      state.isEnabled = false;
      if (!client) {
        customStorage?.clear();
        return;
      }
      await client.optOut();
      client.reset([PostHogPersistedProperty.OptedOut]);
      // A reset keeps it, which would bring the person back.
      dropWaiting();
    },
    getUserId: async () => {
      if (!client || state.isEnabled === false) return undefined;
      await client.ready();
      return client.getDistinctId();
    },
    identify: async ({ id }) => {
      state.userId = id;
      await applyUser();
    },
    reset: async () => {
      state.userId = null;
      await applyUser();
    },
    screen: async (name) => {
      await client?.screen(name);
    },
    setEnabled: async (enabled) => {
      state.isEnabled = enabled;
      if (!client) {
        await open();
      } else if (enabled) {
        await client.optIn();
      } else {
        await client.optOut();
        dropWaiting();
      }
    },
    start: async () => {
      state.isStarted = true;
      await open();
    },
    track: (event, properties) => {
      client?.capture(event, properties);
    },
  };
};
