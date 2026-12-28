import { describe, expect, it, jest } from '@jest/globals';
import {
  crash,
  getCrashlytics,
  recordError,
  setAttributes,
  setUserId,
} from '@react-native-firebase/crashlytics';
import { crashlytics } from '../crashlytics';

jest.mock('@react-native-firebase/crashlytics', () => ({
  crash: jest.fn(),
  getCrashlytics: () => 'instance',
  recordError: jest.fn(),
  setAttributes: jest.fn(() => Promise.resolve(null)),
  setUserId: jest.fn(() => Promise.resolve(null)),
}));

const instance = getCrashlytics();

describe('crashlytics', () => {
  it('records context before the error', () => {
    expect.assertions(3);

    const error = new Error('bug');
    const order: string[] = [];
    jest.mocked(setAttributes).mockImplementationOnce(() => {
      order.push('attributes');
      return Promise.resolve(null);
    });
    jest.mocked(recordError).mockImplementationOnce(() => {
      order.push('error');
    });

    crashlytics().capture(error, { count: 2, ok: true });

    expect(setAttributes).toHaveBeenCalledWith(instance, {
      count: '2',
      ok: 'true',
    });
    expect(recordError).toHaveBeenCalledWith(instance, error);
    expect(order).toStrictEqual(['attributes', 'error']);
  });

  it('sets the user by id and clears it on reset', async () => {
    expect.assertions(2);

    const provider = crashlytics();

    await provider.identify?.({ email: 'a@b.c', id: '1' });

    expect(setUserId).toHaveBeenLastCalledWith(instance, '1');

    await provider.reset?.();

    expect(setUserId).toHaveBeenLastCalledWith(instance, '');
  });

  it('never says who it was when it is anonymous', async () => {
    expect.assertions(1);

    const provider = crashlytics({ isAnonymous: true });
    await provider.identify?.({ id: '1' });
    await provider.reset?.();

    expect(setUserId).not.toHaveBeenCalled();
  });

  it('forces a native crash for testing', () => {
    expect.assertions(1);

    crashlytics().testCrash?.();

    expect(crash).toHaveBeenCalledWith(instance);
  });
});
