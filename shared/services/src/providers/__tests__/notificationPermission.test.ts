import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  getPermissionsAsync,
  requestPermissionsAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import {
  createPermissionRequest,
  getNotificationPermission,
} from '../notificationPermission';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 5, NONE: 2 },
  getNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
}));

const askedAgain = { canAskAgain: true, granted: false };
/** What Android says after Back, and also after a second no. */
const refused = { canAskAgain: false, granted: false };

/** Asks, answers after this long, and tells what the app then knows. */
const ask = async (answer: typeof refused, took: number) => {
  jest.mocked(requestPermissionsAsync).mockImplementationOnce(() => {
    jest.setSystemTime(Date.now() + took);
    return Promise.resolve(answer as never);
  });
  jest.mocked(getPermissionsAsync).mockResolvedValueOnce(answer as never);
  await createPermissionRequest('reminders', 'Reminders')();
  return getNotificationPermission('reminders');
};

describe('notificationPermission', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.replaceProperty(Platform, 'OS', 'android');
    createMMKV({ id: 'notification-permission' }).clearAll();
  });

  it('may ask again each time someone goes back', async () => {
    expect.assertions(2);

    await expect(ask(refused, 2000)).resolves.toBe('unasked');
    await expect(ask(refused, 2000)).resolves.toBe('unasked');
  });

  it('is blocked after the second no', async () => {
    expect.assertions(2);

    await expect(ask(askedAgain, 2000)).resolves.toBe('unasked');
    await expect(ask(refused, 2000)).resolves.toBe('denied');
  });

  it('is blocked when the phone answers without a question', async () => {
    expect.assertions(2);

    await expect(ask(refused, 2000)).resolves.toBe('unasked');
    await expect(ask(refused, 50)).resolves.toBe('denied');
  });

  it('is blocked after the first no on an iPhone', async () => {
    expect.assertions(1);

    jest.replaceProperty(Platform, 'OS', 'ios');

    await expect(ask(refused, 2000)).resolves.toBe('denied');
  });

  it('asks once for many reminders', async () => {
    expect.assertions(2);

    jest.mocked(requestPermissionsAsync).mockResolvedValue(refused as never);
    const request = createPermissionRequest('reminders', 'Reminders');

    await expect(Promise.all([request(), request()])).resolves.toStrictEqual([
      false,
      false,
    ]);
    expect(requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });
});
