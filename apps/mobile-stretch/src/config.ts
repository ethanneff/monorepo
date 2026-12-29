type Value = string | undefined;

// Expo only replaces `process.env.EXPO_PUBLIC_*` when it is written out in full.
export const config = {
  // A release build that forgets the variable counts as production.
  environment:
    (process.env.EXPO_PUBLIC_ENVIRONMENT as Value) ??
    (__DEV__ ? 'development' : 'production'),
  hotUpdaterKey: process.env.EXPO_PUBLIC_HOT_UPDATER_KEY as Value,
  hotUpdaterUrl: process.env.EXPO_PUBLIC_HOT_UPDATER_URL as Value,
  posthogKey: process.env.EXPO_PUBLIC_POSTHOG_KEY as Value,
  revenuecatAndroidKey: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY as Value,
  revenuecatIosKey: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY as Value,
  sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN as Value,
  supabaseKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY as Value,
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL as Value,
};
