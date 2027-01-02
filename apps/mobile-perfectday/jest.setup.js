// Every test gets services with no vendor behind them, and reminders that work.
jest.mock('@/services', () => {
  const { createServices } = jest.requireActual('@shared/services');
  const answer = (value) => jest.fn(() => Promise.resolve(value));
  return {
    hasStore: false,
    services: createServices({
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
jest.mock('expo-localization', () => ({
  getCalendars: jest.fn(() => [
    { timeZone: new Intl.DateTimeFormat().resolvedOptions().timeZone },
  ]),
}));
jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0' }));
jest.mock('expo-crypto', () => ({
  randomUUID: () => require('node:crypto').randomUUID(),
}));
jest.mock('expo-splash-screen', () => ({
  hide: jest.fn(),
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('expo-haptics', () => ({
  ImpactFeedbackStyle: { Light: 'light' },
  impactAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success' },
  notificationAsync: jest.fn(() => Promise.resolve()),
}));
// The stand-in for MMKV keeps nothing in files.
jest.mock('expo-file-system', () => ({
  File: class {
    create = jest.fn();
    exists = false;
    uri = 'file:///phone/file';
    write = jest.fn();
  },
  Paths: { cache: 'file:///cache', document: 'file:///phone' },
}));
jest.mock('expo', () => ({ requireOptionalNativeModule: () => null }));
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(() => Promise.resolve({ type: 'opened' })),
}));
jest.mock('@/data/client', () => ({ supabase: undefined }));
// These tests move through the whole app, so they need the real navigation.
jest.mock('@react-navigation/core', () =>
  jest.requireActual('@react-navigation/core'),
);
jest.mock('expo-sharing', () => ({
  shareAsync: jest.fn(() => Promise.resolve()),
}));
