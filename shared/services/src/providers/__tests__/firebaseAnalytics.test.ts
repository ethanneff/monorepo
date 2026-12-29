import { describe, expect, it, jest } from '@jest/globals';
import {
  getAnalytics,
  logEvent,
  resetAnalyticsData,
  setAnalyticsCollectionEnabled,
  setUserId,
} from '@react-native-firebase/analytics';
import { firebaseAnalytics } from '../firebaseAnalytics';

jest.mock('@react-native-firebase/analytics', () => ({
  getAnalytics: () => 'instance',
  logEvent: jest.fn(),
  resetAnalyticsData: jest.fn(() => Promise.resolve()),
  setAnalyticsCollectionEnabled: jest.fn(() => Promise.resolve()),
  setUserId: jest.fn(() => Promise.resolve()),
}));

const instance = getAnalytics();

describe('firebaseAnalytics', () => {
  it('stops, then forgets this copy of the app', async () => {
    expect.assertions(3);

    await firebaseAnalytics().forget?.();

    expect(setAnalyticsCollectionEnabled).toHaveBeenCalledWith(instance, false);
    expect(resetAnalyticsData).toHaveBeenCalledWith(instance);
    expect(
      jest.mocked(setAnalyticsCollectionEnabled).mock.invocationCallOrder[0],
    ).toBeLessThan(jest.mocked(resetAnalyticsData).mock.invocationCallOrder[0]);
  });

  it('converts booleans and shortens long text', async () => {
    expect.assertions(1);

    await firebaseAnalytics().track('done', {
      count: 2,
      note: 'x'.repeat(150),
      ok: true,
    });

    expect(logEvent).toHaveBeenCalledWith(instance, 'done', {
      count: 2,
      note: 'x'.repeat(100),
      ok: 'true',
    });
  });

  it('logs screens', async () => {
    expect.assertions(1);

    await firebaseAnalytics().screen('Home');

    expect(logEvent).toHaveBeenCalledWith(instance, 'screen_view', {
      screen_class: 'Home',
      screen_name: 'Home',
    });
  });

  it('sets the user by id and clears it on reset', async () => {
    expect.assertions(2);

    const provider = firebaseAnalytics();

    await provider.identify?.({ email: 'a@b.c', id: '1' });

    expect(setUserId).toHaveBeenLastCalledWith(instance, '1');

    await provider.reset?.();

    expect(setUserId).toHaveBeenLastCalledWith(instance, null);
  });

  it('stays off without touching anything else', async () => {
    expect.assertions(2);

    await firebaseAnalytics().setEnabled(false);

    expect(setAnalyticsCollectionEnabled).toHaveBeenCalledWith(instance, false);
    expect(resetAnalyticsData).not.toHaveBeenCalled();
  });

  it('drops what still waits to be sent when someone opts out', async () => {
    expect.assertions(2);

    const provider = firebaseAnalytics();

    await provider.setEnabled(true);
    await provider.setEnabled(false);

    expect(jest.mocked(setAnalyticsCollectionEnabled).mock.calls).toStrictEqual(
      [
        [instance, true],
        [instance, false],
      ],
    );
    expect(resetAnalyticsData).toHaveBeenCalledTimes(1);
  });
});
