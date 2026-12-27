import PostHog, { PostHogPersistedProperty } from 'posthog-react-native';
import { type AnalyticsProvider } from '../types';

type Options = { host?: string; key: string };

export const posthog = ({ host, key }: Options): AnalyticsProvider => {
  let client: null | PostHog = null;

  return {
    identify: ({ id }) => {
      client?.identify(id);
    },
    reset: async () => {
      if (!client) return;
      await client.ready();
      // Nobody was signed in, so keep the same anonymous ID.
      if (client.getDistinctId() === client.getAnonymousId()) return;
      // Without this, signing out would turn tracking back on.
      client.reset([PostHogPersistedProperty.OptedOut]);
    },
    screen: async (name) => {
      await client?.screen(name);
    },
    setEnabled: async (enabled) => {
      await (enabled ? client?.optIn() : client?.optOut());
    },
    start: () => {
      client = new PostHog(key, { captureAppLifecycleEvents: true, host });
    },
    track: (event, properties) => {
      client?.capture(event, properties);
    },
  };
};
