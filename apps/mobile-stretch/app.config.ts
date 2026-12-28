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

/** Stops a build that would ship with a service turned off or with test tools. */
const appConfig = ({ config }: Pick<ConfigContext, 'config'>) => {
  const isRelease = process.env.NODE_ENV === 'production';
  // A release build that forgets the variable counts as production.
  const environment = String(
    process.env.EXPO_PUBLIC_ENVIRONMENT ?? process.env.NODE_ENV,
  );
  const missing = keys.filter((key) => (process.env[key] ?? '') === '');
  // `expo export --platform web` ships no services, so it needs no keys.
  const isWeb = process.argv.includes('web');
  // `pnpm check:bundle` proves that this stop is not the only one.
  const isAllowed =
    ['production', 'staging'].includes(environment) ||
    process.env.CHECK_BUNDLE === 'true';
  if (isRelease && !isWeb && !isAllowed) {
    throw new Error(
      `EXPO_PUBLIC_ENVIRONMENT must be production or staging in a release build, not "${environment}". Check .env.local.`,
    );
  }
  if (environment === 'production' && !isWeb && missing.length > 0) {
    throw new Error(`Missing keys: ${missing.join(', ')}`);
  }
  return config as ExpoConfig;
};

export default appConfig;
