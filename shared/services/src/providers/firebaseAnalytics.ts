import {
  getAnalytics,
  logEvent,
  resetAnalyticsData,
  setAnalyticsCollectionEnabled,
  setUserId,
} from '@react-native-firebase/analytics';
import { type AnalyticsProvider, type Properties } from '../types';

const MAX_TEXT_LENGTH = 100;

/** Firebase accepts only numbers and text of up to 100 characters. */
const toParameters = (properties: Properties) =>
  Object.fromEntries(
    Object.entries(properties).map(([key, value]) => [
      key,
      typeof value === 'number'
        ? value
        : String(value).slice(0, MAX_TEXT_LENGTH),
    ]),
  );

export const firebaseAnalytics = (): AnalyticsProvider => {
  let isOn = false;

  /** Also drops what was counted before and still waits to be sent. */
  const stop = async () => {
    isOn = false;
    await setAnalyticsCollectionEnabled(getAnalytics(), false);
    await resetAnalyticsData(getAnalytics());
  };

  return {
    forget: stop,
    identify: async ({ id }) => {
      await setUserId(getAnalytics(), id);
    },
    reset: async () => {
      await setUserId(getAnalytics(), null);
    },
    screen: (name) => {
      logEvent(getAnalytics(), 'screen_view', {
        screen_class: name,
        screen_name: name,
      });
    },
    setEnabled: async (enabled) => {
      if (isOn && !enabled) {
        await stop();
        return;
      }
      isOn = enabled;
      await setAnalyticsCollectionEnabled(getAnalytics(), enabled);
    },
    track: (event, properties = {}) => {
      logEvent(getAnalytics(), event, toParameters(properties));
    },
  };
};
