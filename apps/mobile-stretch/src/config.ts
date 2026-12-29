// Expo only replaces `process.env.EXPO_PUBLIC_*` when it is written out in full.
export const config = {
  // A release build that forgets the variable counts as production.
  environment:
    process.env.EXPO_PUBLIC_ENVIRONMENT ??
    (__DEV__ ? 'development' : 'production'),
  hotUpdaterKey: process.env.EXPO_PUBLIC_HOT_UPDATER_KEY,
  hotUpdaterUrl: process.env.EXPO_PUBLIC_HOT_UPDATER_URL,
  posthogKey: process.env.EXPO_PUBLIC_POSTHOG_KEY,
  revenuecatAndroidKey: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
  revenuecatIosKey: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
  sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
  supabaseKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
};
