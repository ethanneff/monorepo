import type * as Shared from '@shared/services';
import { beforeAll, describe, expect, it, jest } from '@jest/globals';
import { type ServicesConfig } from '@shared/services';

// The real file, with every key set, as in a release. The other tests replace it.
jest.unmock('@/services');
jest.mock('../config', () => ({
  config: {
    environment: 'production',
    posthogKey: 'made-up',
    revenuecatAndroidKey: 'made-up',
    revenuecatIosKey: 'made-up',
    sentryDsn: 'made-up',
    supabaseKey: 'made-up',
    supabaseUrl: 'https://made-up.invalid',
  },
}));
// eslint-disable-next-line jest/valid-mock-module-path -- it can't read this package's exports
jest.mock('@shared/services', () => ({
  ...jest.requireActual<typeof Shared>('@shared/services'),
  createServices: jest.fn(() => ({})),
}));
jest.mock('@hot-updater/react-native', () => ({ HotUpdater: {} }));
jest.mock('@react-native-firebase/analytics', () => ({}));
jest.mock('@react-native-firebase/crashlytics', () => ({}));
jest.mock('@sentry/react-native', () => ({ init: jest.fn() }));
jest.mock('expo', () => ({ requireOptionalNativeModule: () => null }));
jest.mock('expo-notifications', () => ({}));
jest.mock('posthog-react-native', () => ({ __esModule: true }));
jest.mock('react-native-purchases', () => ({ __esModule: true }));

const getConfig = (): ServicesConfig => {
  const { createServices } =
    jest.requireMock<typeof Shared>('@shared/services');
  const [[config]] = jest.mocked(createServices).mock.calls;

  return config;
};

describe('what Oddquest promises about its vendors', () => {
  const found: { config: ServicesConfig } = { config: {} };

  beforeAll(() => {
    // A development build has the stand-in store around the real one.
    Object.assign(globalThis, { __DEV__: false });
    jest.requireActual('../services');
    Object.assign(globalThis, { __DEV__: true });
    found.config = getConfig();
  });

  it('sends reports that don’t say who someone is', () => {
    const { errors = [] } = found.config;

    expect(errors).toHaveLength(2);
    expect(errors.filter((provider) => provider.identify)).toStrictEqual([]);
  });

  it('starts Sentry without counting each opening', () => {
    const { init } = jest.requireMock<{ init: jest.Mock }>(
      '@sentry/react-native',
    );

    void found.config.errors?.at(1)?.start?.();

    expect(init).toHaveBeenCalledWith(
      expect.objectContaining({ enableAutoSessionTracking: false }),
    );
  });

  it('never tells the store’s service who is in the statistics', () => {
    const { purchases } = found.config;

    expect(purchases?.getSubscription).toBeDefined();
    expect(purchases).not.toHaveProperty('setAnalyticsId');
  });

  it('can forget someone in all of its statistics', () => {
    const { analytics = [] } = found.config;

    expect(analytics).toHaveLength(2);
    expect(analytics.every((provider) => provider.forget)).toBe(true);
  });

  it('asks for no code to send notifications', () => {
    expect(found.config).not.toHaveProperty('push');
  });
});
