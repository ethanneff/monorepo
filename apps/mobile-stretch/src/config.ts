// Expo only replaces `process.env.EXPO_PUBLIC_*` when it is written out in full.
export const config = {
  environment:
    (process.env.EXPO_PUBLIC_ENVIRONMENT as string | undefined) ??
    'development',
  posthogKey: process.env.EXPO_PUBLIC_POSTHOG_KEY as string | undefined,
  sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN as string | undefined,
};
