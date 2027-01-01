import {
  crash,
  getCrashlytics,
  recordError,
  setAttributes,
  setUserId,
} from '@react-native-firebase/crashlytics';
import { type ErrorsProvider } from '../types';

type Options = {
  /** Leaves the account's ID out of every report. */
  isAnonymous?: boolean;
};

export const crashlytics = ({
  isAnonymous = false,
}: Options = {}): ErrorsProvider => ({
  capture: (error, context = {}) => {
    const instance = getCrashlytics();
    const attributes = Object.fromEntries(
      Object.entries(context).map(([key, value]) => [key, String(value)]),
    );
    void setAttributes(instance, attributes);
    recordError(instance, error);
  },
  ...(!isAnonymous && {
    identify: async ({ id }) => {
      await setUserId(getCrashlytics(), id);
    },
    reset: async () => {
      await setUserId(getCrashlytics(), '');
    },
  }),
  start: () => {
    // Loading the module installs its handler for uncaught JavaScript errors.
    getCrashlytics();
  },
  testCrash: () => {
    crash(getCrashlytics());
  },
});
