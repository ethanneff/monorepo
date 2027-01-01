// Every test gets services with no vendor behind them: the stand-in store,
// reminders that are allowed, and nothing else.
jest.mock('@/services', () => {
  const { createServices } = jest.requireActual('@shared/services');
  const { standIn } = jest.requireActual('@/testing/purchases');
  const answer = (value) => () => Promise.resolve(value);
  return {
    services: createServices({
      purchases: standIn,
      reminders: {
        cancel: answer(),
        cancelAll: answer(),
        getPermission: answer('granted'),
        onOpen: () => () => undefined,
        plan: answer('granted'),
        setDaily: answer('granted'),
        setOnce: answer('granted'),
      },
    }),
  };
});

// Tests count like the app from the stores. A development build never does.
process.env.EXPO_PUBLIC_ENVIRONMENT = 'production';

// Screens work inside the app's own navigation, and also on their own, where
// `fakeNavigation` records what they do.
jest.mock('@react-navigation/core', () => {
  const { useEffect } = require('react');
  const core = jest.requireActual('@react-navigation/core');
  const { fakeNavigation } = jest.requireActual('@/testing/fakeNavigation');
  const useNavigation = () => {
    try {
      return core.useNavigation();
    } catch {
      return fakeNavigation;
    }
  };
  return {
    ...core,
    useFocusEffect: (effect) => {
      if (useNavigation() === fakeNavigation) useEffect(effect, [effect]);
      else core.useFocusEffect(effect);
    },
    useNavigation,
    usePreventRemove: (...input) => {
      if (useNavigation() !== fakeNavigation) core.usePreventRemove(...input);
    },
  };
});

// The phone's time zone. A test that changes it takes a flight.
jest.mock('expo-localization', () => ({
  getCalendars: jest.fn(() => [
    { timeZone: new Intl.DateTimeFormat().resolvedOptions().timeZone },
  ]),
}));
// Nobody lives where the law asks for an age, unless a test says so.
jest.mock('expo', () => ({ requireOptionalNativeModule: () => null }));
jest.mock('expo-age-range', () => ({
  getRequiredRegulatoryFeaturesAsync: jest.fn(() => Promise.resolve([])),
  isEligibleForAgeFeaturesAsync: jest.fn(() => Promise.resolve(false)),
  requestAgeRangeAsync: jest.fn(),
  requestAgeSignalsAccessAsync: jest.fn(),
}));
jest.mock('expo-application', () => ({
  nativeApplicationVersion: '1.0.0',
  nativeBuildVersion: '1',
}));
jest.mock('expo-image', () => {
  const { createElement } = require('react');
  const Image = (properties) => createElement('Image', properties);
  Image.clearDiskCache = jest.fn(() => Promise.resolve(true));
  Image.clearMemoryCache = jest.fn(() => Promise.resolve(true));
  return { Image };
});
jest.mock('expo-splash-screen', () => ({
  hide: jest.fn(),
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('expo-device', () => ({ isDevice: true }));
jest.mock('expo-image-picker', () => ({
  getPendingResultAsync: jest.fn(() => Promise.resolve(null)),
  launchCameraAsync: jest.fn(() =>
    Promise.resolve({ assets: null, canceled: true }),
  ),
  launchImageLibraryAsync: jest.fn(() =>
    Promise.resolve({ assets: null, canceled: true }),
  ),
  requestCameraPermissionsAsync: jest.fn(() =>
    Promise.resolve({ canAskAgain: true, granted: true, status: 'granted' }),
  ),
  UIImagePickerPreferredAssetRepresentationMode: { Compatible: 'compatible' },
}));
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(() => Promise.resolve(true)),
  shareAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('expo-haptics', () => ({
  ImpactFeedbackStyle: { Heavy: 'heavy', Light: 'light', Medium: 'medium' },
  impactAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: {
    Error: 'error',
    Success: 'success',
    Warning: 'warning',
  },
  notificationAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('react-native-view-shot', () => ({
  captureRef: jest.fn(() => Promise.resolve('file:///phone/capture.png')),
}));
require('@shopify/flash-list/jestSetup');
