import { Platform } from 'react-native';

/** What people call the place that takes the payment. */
export const storeName =
  Platform.OS === 'android' ? 'Google Play' : 'the App Store';
