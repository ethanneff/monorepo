import { Platform } from 'react-native';

/** What people call the place that takes the payment. */
export const storeName =
  Platform.OS === 'android' ? 'Google Play' : 'the App Store';

/** The same, to begin a sentence. */
export const storeTitle =
  Platform.OS === 'android' ? 'Google Play' : 'The App Store';

/** Where the phone lets people cancel. Oddquest has no page called Settings. */
export const getCancelPlace = (): string =>
  Platform.OS === 'android' ? 'Google Play' : 'iPhone Settings';

/**
When to cancel a trial at the latest. Apple asks for 24 hours
(https://support.apple.com/118428), and Google for any time before the end
(https://support.google.com/googleplay/answer/2476088).
*/
export const getCancelTime = (): string =>
  Platform.OS === 'android'
    ? 'before the trial ends'
    : 'at least 24 hours before the trial ends';
