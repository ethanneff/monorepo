import { describe, expect, it, jest } from '@jest/globals';
import * as Sentry from '@sentry/react-native';
import { sentry } from '../sentry';

jest.mock('@sentry/react-native', () => ({
  captureException: jest.fn(),
  init: jest.fn(),
  setUser: jest.fn(),
}));

const options = { dsn: 'https://key@sentry.io/1', environment: 'production' };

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
});
