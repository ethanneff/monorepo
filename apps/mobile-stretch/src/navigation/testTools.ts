// Metro leaves out a `require` that can never run, but only when the check is
// written out here in full. `pnpm check:bundle` proves it.
/** Shortcuts for walking through the app. Missing from production builds. */
export const testTools =
  (process.env.EXPO_PUBLIC_ENVIRONMENT ?? __DEV__) &&
  process.env.EXPO_PUBLIC_ENVIRONMENT !== 'production'
    ? (require('@/testing/tools') as typeof import('@/testing/tools'))
    : undefined;
