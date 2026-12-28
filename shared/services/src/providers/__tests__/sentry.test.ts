import { describe, expect, it, jest } from '@jest/globals';
import * as Sentry from '@sentry/react-native';
import { sentry } from '../sentry';

jest.mock('@sentry/react-native', () => ({
  captureException: jest.fn(),
  init: jest.fn(),
  setUser: jest.fn(),
}));

const options = { dsn: 'https://key@sentry.io/1', environment: 'production' };

const startAnonymous = () => {
  const provider = sentry({ ...options, isAnonymous: true });
  void provider.start?.();
  return { provider, settings: jest.mocked(Sentry.init).mock.lastCall?.[0] };
};

describe('sentry', () => {
  it('leaves native crashes to crashlytics', () => {
    expect.assertions(1);

    void sentry(options).start?.();

    expect(Sentry.init).toHaveBeenCalledWith({
      ...options,
      enableNativeCrashHandling: false,
    });
  });

  it('sends context as extra data', () => {
    expect.assertions(1);

    const error = new Error('bug');

    sentry(options).capture(error, { screen: 'Home' });

    expect(Sentry.captureException).toHaveBeenCalledWith(error, {
      extra: { screen: 'Home' },
    });
  });

  it('sets the user by id only', () => {
    expect.assertions(2);

    const provider = sentry(options);

    void provider.identify?.({ email: 'a@b.c', id: '1' });

    expect(Sentry.setUser).toHaveBeenLastCalledWith({ id: '1' });

    void provider.reset?.();

    expect(Sentry.setUser).toHaveBeenLastCalledWith(null);
  });

  describe('when it is anonymous', () => {
    it('says nothing until something fails', () => {
      expect.assertions(1);

      expect(startAnonymous().settings).toStrictEqual({
        ...options,
        beforeBreadcrumb: expect.any(Function),
        enableAutoSessionTracking: false,
        enableNativeCrashHandling: false,
        enableNetworkBreadcrumbs: false,
      });
    });

    it('never says who it was', () => {
      expect.assertions(1);

      const { provider } = startAnonymous();
      void provider.identify?.({ id: '1' });
      void provider.reset?.();

      expect(Sentry.setUser).not.toHaveBeenCalled();
    });

    it('keeps only the server of an address, which can hold an account ID', () => {
      expect.assertions(2);

      const clean = startAnonymous().settings?.beforeBreadcrumb;

      expect(
        clean?.({
          category: 'xhr',
          data: { status_code: 200, url: 'https://api.example.com/v1/1?a=b' },
        }),
      ).toStrictEqual({
        category: 'xhr',
        data: { status_code: 200, url: 'https://api.example.com' },
      });
      expect(clean?.({ message: 'tap' })).toStrictEqual({ message: 'tap' });
    });
  });
});
