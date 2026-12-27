import { type ConfigContext, type ExpoConfig } from 'expo/config';

const keys = [
  'EXPO_PUBLIC_SENTRY_DSN',
  'EXPO_PUBLIC_POSTHOG_KEY',
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'EXPO_PUBLIC_REVENUECAT_IOS_KEY',
  'EXPO_PUBLIC_REVENUECAT_ANDROID_KEY',
  'EXPO_PUBLIC_HOT_UPDATER_URL',
  'EXPO_PUBLIC_HOT_UPDATER_KEY',
];

// A release build that forgets the variable counts as production.
const isProduction = () =>
  process.env.EXPO_PUBLIC_ENVIRONMENT === undefined
    ? process.env.NODE_ENV === 'production'
    : process.env.EXPO_PUBLIC_ENVIRONMENT === 'production';

/** Stops a production build that would ship with a service turned off. */
const appConfig = ({ config }: Pick<ConfigContext, 'config'>) => {
  const missing = keys.filter((key) => !process.env[key]);
  // `expo export --platform web` ships no services, so it needs no keys.
  const isWeb = process.argv.includes('web');
  if (isProduction() && !isWeb && missing.length > 0) {
    throw new Error(`Missing keys: ${missing.join(', ')}`);
  }
  return config as ExpoConfig;
};

export default appConfig;
