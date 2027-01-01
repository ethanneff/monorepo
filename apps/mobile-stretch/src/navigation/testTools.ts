// Metro leaves out a `require` that can never run, but only when the check is
// written out here in full. `pnpm check:bundle` proves it.
/** Shortcuts for walking through the app. Only in development and staging builds. */
export const testTools =
  __DEV__ || process.env.EXPO_PUBLIC_ENVIRONMENT === 'staging'
    ? (require('@/testing/tools') as typeof import('@/testing/tools'))
    : undefined;
