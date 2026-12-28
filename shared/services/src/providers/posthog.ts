import PostHog, { PostHogPersistedProperty } from 'posthog-react-native';
import { type AnalyticsProvider } from '../types';

type Options = { host?: string; key: string };

export const posthog = ({ host, key }: Options): AnalyticsProvider => {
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
      // No app uses flags. These stop asking for them on sign-in and at launch.
      disableRemoteFeatureFlags: true,
      host,
      preloadFeatureFlags: false,
    });
    if (state.isEnabled) await client.optIn();
    await applyUser();
  };

  return {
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
      if (client) await (enabled ? client.optIn() : client.optOut());
      else await open();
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
