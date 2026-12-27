/* eslint-disable @typescript-eslint/no-deprecated -- see messaging.ts */
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import {
  deleteToken,
  getToken,
  onTokenRefresh,
} from '@react-native-firebase/messaging';
import {
  getPermissionsAsync,
  requestPermissionsAsync,
} from 'expo-notifications';
import { createMMKV } from 'react-native-mmkv';
import { type PushProvider } from '../../types';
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

const RETRY = 30_000;
const offline = new Error('offline');
const denied = { granted: false } as never;

const ignore = async (action: Promise<void>) => {
  try {
    await action;
  } catch {
    // The test checks what happens next.
  }
};

const never = async () => {
  await new Promise(jest.fn());
};

const setup = () => {
  const saveToken = jest.fn<(token: string) => Promise<void>>();
  const removeToken = jest.fn<(token: string) => Promise<void>>();
  saveToken.mockResolvedValue();
  removeToken.mockResolvedValue();
  const provider = messaging({ removeToken, saveToken });
  return { provider, removeToken, saveToken };
};

const identify = async (provider: PushProvider, id: string) => {
  await provider.identify?.({ id });
};

const signedIn = async () => {
  const context = setup();
  await context.provider.identify?.({ id: 'ana' });
  return context;
};

describe('messaging', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    const storage = createMMKV({ id: 'push' });
    storage.remove('token');
    storage.remove('stale');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('saves the token after permission is granted', async () => {
    expect.assertions(2);

    const { provider, saveToken } = setup();
    jest.mocked(getPermissionsAsync).mockResolvedValueOnce(denied);
    await provider.identify?.({ id: 'ana' });

    await expect(provider.register()).resolves.toBe('granted');
    expect(saveToken.mock.calls).toStrictEqual([['token-1']]);
  });

  it('returns denied without asking for a token', async () => {
    expect.assertions(2);

    const { provider } = setup();
    jest.mocked(requestPermissionsAsync).mockResolvedValueOnce(denied);

    await expect(provider.register()).resolves.toBe('denied');
    expect(getToken).not.toHaveBeenCalled();
  });

  it('saves the token at sign-in when permission was already granted', async () => {
    expect.assertions(2);

    const { saveToken } = await signedIn();

    expect(saveToken).toHaveBeenCalledWith('token-1');
    expect(requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('leaves people who never allowed notifications alone', async () => {
    expect.assertions(2);

    const { provider } = setup();
    jest.mocked(getPermissionsAsync).mockResolvedValueOnce(denied);

    await provider.identify?.({ id: 'ana' });
    await provider.unregister();
    await provider.reset?.();

    expect(getToken).not.toHaveBeenCalled();
    expect(deleteToken).not.toHaveBeenCalled();
  });

  it('saves a refreshed token', async () => {
    expect.assertions(2);

    const { provider, saveToken } = await signedIn();
    await provider.register();

    expect(onTokenRefresh).toHaveBeenCalledTimes(1);

    jest.mocked(getToken).mockResolvedValueOnce('token-2');
    jest.mocked(onTokenRefresh).mock.lastCall?.[1]('token-2');
    await jest.advanceTimersByTimeAsync(0);

    expect(saveToken).toHaveBeenLastCalledWith('token-2');
  });

  it('tries again when saving fails', async () => {
    expect.assertions(2);

    const { provider, saveToken } = setup();
    saveToken.mockRejectedValueOnce(offline);

    await expect(identify(provider, 'ana')).rejects.toBe(offline);

    await jest.advanceTimersByTimeAsync(RETRY);

    expect(saveToken).toHaveBeenCalledTimes(2);
  });

  it('gives up on a save that never answers, then tries again', async () => {
    expect.assertions(2);

    const { provider, saveToken } = setup();
    saveToken.mockImplementationOnce(never);
    const handleFailure = jest.fn();

    void identify(provider, 'ana').catch(handleFailure);
    await jest.advanceTimersByTimeAsync(0);
    await jest.advanceTimersByTimeAsync(10_000);

    expect(handleFailure).toHaveBeenCalledWith(
      new Error('Saving token timed out'),
    );

    await jest.advanceTimersByTimeAsync(RETRY);

    expect(saveToken).toHaveBeenCalledTimes(2);
  });

  it('removes and deletes the token on sign-out, even after a restart', async () => {
    expect.assertions(2);

    await signedIn();
    const { provider, removeToken } = setup();

    await provider.unregister();

    expect(removeToken).toHaveBeenCalledWith('token-1');
    expect(deleteToken).toHaveBeenCalledTimes(1);
  });

  it('keeps trying to delete the token after an offline sign-out', async () => {
    expect.assertions(3);

    const { provider, removeToken } = await signedIn();
    removeToken.mockRejectedValue(offline);
    jest.mocked(deleteToken).mockRejectedValueOnce(offline);

    await expect(provider.unregister()).rejects.toBe(offline);
    expect(deleteToken).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(RETRY);

    expect(deleteToken).toHaveBeenCalledTimes(2);
  });

  it('finishes an offline sign-out the next time the app opens', async () => {
    expect.assertions(1);

    const { provider } = await signedIn();
    jest.mocked(deleteToken).mockRejectedValueOnce(offline);
    await ignore(provider.unregister());
    jest.clearAllTimers();
    jest.mocked(deleteToken).mockClear();

    await setup().provider.reset?.();

    expect(deleteToken).toHaveBeenCalledTimes(1);
  });

  it('never gives the next person a token the last one still owns', async () => {
    expect.assertions(3);

    const { provider, saveToken } = await signedIn();
    jest.mocked(deleteToken).mockRejectedValue(offline);
    await ignore(provider.unregister());
    saveToken.mockClear();

    await expect(identify(provider, 'ben')).rejects.toBe(offline);
    expect(saveToken).not.toHaveBeenCalled();

    jest.mocked(deleteToken).mockResolvedValue();
    await jest.advanceTimersByTimeAsync(RETRY);

    expect(saveToken).toHaveBeenCalledTimes(1);
  });

  it('deletes the token when a session ends by itself', async () => {
    expect.assertions(1);

    const { provider } = await signedIn();

    await provider.reset?.();

    expect(deleteToken).toHaveBeenCalledTimes(1);
  });

  it('deletes the token even if notifications were turned off since', async () => {
    expect.assertions(1);

    const { provider } = await signedIn();
    jest.mocked(getPermissionsAsync).mockResolvedValue(denied);

    await provider.unregister();
    jest
      .mocked(getPermissionsAsync)
      .mockResolvedValue({ granted: true } as never);

    expect(deleteToken).toHaveBeenCalledTimes(1);
  });
});
/* eslint-enable @typescript-eslint/no-deprecated */
