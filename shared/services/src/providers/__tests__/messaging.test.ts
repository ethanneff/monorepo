/* eslint-disable @typescript-eslint/no-deprecated -- see messaging.ts */
import { describe, expect, it, jest } from '@jest/globals';
import {
  deleteToken,
  getToken,
  onTokenRefresh,
} from '@react-native-firebase/messaging';
import {
  getPermissionsAsync,
  requestPermissionsAsync,
} from 'expo-notifications';
import { messaging } from '../messaging';

jest.mock('@react-native-firebase/messaging', () => ({
  deleteToken: jest.fn(() => Promise.resolve()),
  getMessaging: () => 'instance',
  getToken: jest.fn(() => Promise.resolve('token-1')),
  onTokenRefresh: jest.fn(() => () => undefined),
}));

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 5 },
  getPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
}));

const setup = () => {
  const saveToken = jest.fn<(token: string) => Promise<void>>();
  const removeToken = jest.fn<(token: string) => Promise<void>>();
  saveToken.mockResolvedValue();
  removeToken.mockResolvedValue();
  const provider = messaging({ removeToken, saveToken });
  return { provider, removeToken, saveToken };
};

describe('messaging', () => {
  it('saves the token after permission is granted', async () => {
    expect.assertions(2);

    const { provider, saveToken } = setup();

    await expect(provider.register()).resolves.toBe('granted');
    expect(saveToken).toHaveBeenCalledWith('token-1');
  });

  it('returns denied without asking for a token', async () => {
    expect.assertions(2);

    const { provider } = setup();
    jest
      .mocked(requestPermissionsAsync)
      .mockResolvedValueOnce({ granted: false } as never);

    await expect(provider.register()).resolves.toBe('denied');
    expect(getToken).not.toHaveBeenCalled();
  });

  it('saves a refreshed token once, however often it registers', async () => {
    expect.assertions(2);

    const { provider, saveToken } = setup();

    await provider.register();
    await provider.register();

    expect(onTokenRefresh).toHaveBeenCalledTimes(1);

    const refresh = jest.mocked(onTokenRefresh).mock.lastCall?.[1];
    await refresh?.('token-2');

    expect(saveToken).toHaveBeenLastCalledWith('token-2');
  });

  it('removes the token after a restart, without registering again', async () => {
    expect.assertions(2);

    const { provider, removeToken } = setup();

    await provider.unregister();

    expect(removeToken).toHaveBeenCalledWith('token-1');
    expect(deleteToken).toHaveBeenCalledTimes(1);
  });

  it('saves the token at sign-in when permission was already granted', async () => {
    expect.assertions(2);

    const { provider, saveToken } = setup();

    await provider.identify?.({ id: '1' });

    expect(saveToken).toHaveBeenCalledWith('token-1');
    expect(requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('leaves people who never allowed notifications alone', async () => {
    expect.assertions(1);

    const { provider } = setup();
    jest
      .mocked(getPermissionsAsync)
      .mockResolvedValueOnce({ granted: false } as never)
      .mockResolvedValueOnce({ granted: false } as never);

    await provider.identify?.({ id: '1' });
    await provider.unregister();

    expect(getToken).not.toHaveBeenCalled();
  });

  it('invalidates the token even when removal fails', async () => {
    expect.assertions(2);

    const { provider, removeToken } = setup();
    await provider.register();
    removeToken.mockRejectedValue(new Error('offline'));

    await expect(provider.unregister()).rejects.toThrow('offline');
    expect(deleteToken).toHaveBeenCalledTimes(1);
  });
});
/* eslint-enable @typescript-eslint/no-deprecated */
