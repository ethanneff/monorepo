import { type ConfigContext, type ExpoConfig } from 'expo/config';

const keys = ['EXPO_PUBLIC_SENTRY_DSN', 'EXPO_PUBLIC_POSTHOG_KEY'];

/** Stops a production build that would ship with a service turned off. */
const appConfig = ({ config }: Pick<ConfigContext, 'config'>) => {
  const missing = keys.filter((key) => !process.env[key]);
  if (
    process.env.EXPO_PUBLIC_ENVIRONMENT === 'production' &&
    missing.length > 0
  ) {
    throw new Error(`Missing keys: ${missing.join(', ')}`);
  }
  return config as ExpoConfig;
};

export default appConfig;
