import * as Sentry from '@sentry/react-native';
import { type ErrorsProvider } from '../types';

type Options = { dsn: string; environment: string };

export const sentry = (options: Options): ErrorsProvider => ({
  capture: (error, context) => {
    Sentry.captureException(error, { extra: context });
  },
  identify: ({ id }) => {
    Sentry.setUser({ id });
  },
  reset: () => {
    Sentry.setUser(null);
  },
  start: () => {
    // Crashlytics owns native crashes. Two native crash handlers can interfere.
    Sentry.init({ ...options, enableNativeCrashHandling: false });
  },
});
