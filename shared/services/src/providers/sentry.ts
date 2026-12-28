import * as Sentry from '@sentry/react-native';
import { type ErrorsProvider } from '../types';

type Options = {
  dsn: string;
  environment: string;
  /**
  Sends reports only when something fails, and without the account's ID.
  Otherwise Sentry also hears of every time the app is opened.
  */
  isAnonymous?: boolean;
};

/** A path or a query can hold an account's ID, and the server is enough. */
const keepServer = (breadcrumb: Sentry.Breadcrumb): Sentry.Breadcrumb => {
  const url: unknown = breadcrumb.data?.url;
  if (typeof url !== 'string') return breadcrumb;
  const [server] = /^[a-z]+:\/\/[^#/?]+/iu.exec(url) ?? [''];
  return { ...breadcrumb, data: { ...breadcrumb.data, url: server } };
};

const anonymous = {
  beforeBreadcrumb: keepServer,
  enableAutoSessionTracking: false,
  // These come from the phone, and skip `beforeBreadcrumb`.
  enableNetworkBreadcrumbs: false,
};

export const sentry = ({
  isAnonymous = false,
  ...options
}: Options): ErrorsProvider => ({
  capture: (error, context) => {
    Sentry.captureException(error, { extra: context });
  },
  ...(!isAnonymous && {
    identify: ({ id }) => {
      Sentry.setUser({ id });
    },
    reset: () => {
      Sentry.setUser(null);
    },
  }),
  start: () => {
    // Crashlytics owns native crashes. Two native crash handlers can interfere.
    Sentry.init({
      ...options,
      enableNativeCrashHandling: false,
      ...(isAnonymous && anonymous),
    });
  },
});
