import { describe, expect, it, jest } from '@jest/globals';
import { hotUpdater } from '../hotUpdater';

const mockClient = {
  checkForUpdate: jest.fn<(options: object) => Promise<unknown>>(),
  reload: jest.fn(() => Promise.resolve()),
};

const mockInit = jest.fn((input: object) => ({ ...mockClient, input }));

jest.mock('@hot-updater/react-native', () => ({
  HotUpdater: { init: (input: object) => mockInit(input) },
}));

const options = { baseURL: 'https://updates.example.com', key: 'client_1' };

const offer = (shouldForceUpdate: boolean, isDownloaded = true) => {
  const updateBundle = jest.fn(() => Promise.resolve(isDownloaded));
  mockClient.checkForUpdate.mockResolvedValue({
    shouldForceUpdate,
    updateBundle,
  });
  return updateBundle;
};

describe('hotUpdater', () => {
  it('connects with the client key', () => {
    expect.assertions(1);

    hotUpdater(options);

    expect(mockInit).toHaveBeenCalledWith({
      baseURL: options.baseURL,
      requestHeaders: { 'x-api-key': 'client_1' },
    });
  });

  it('checks by fingerprint and returns none without an update', async () => {
    expect.assertions(2);

    mockClient.checkForUpdate.mockResolvedValue(null);

    await expect(hotUpdater(options).check()).resolves.toBe('none');
    expect(mockClient.checkForUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ updateStrategy: 'fingerprint' }),
    );
  });

  it('downloads an update and returns staged', async () => {
    expect.assertions(2);

    const updateBundle = offer(false);

    await expect(hotUpdater(options).check()).resolves.toBe('staged');
    expect(updateBundle).toHaveBeenCalledTimes(1);
  });

  it('returns required for a forced update', async () => {
    expect.assertions(1);

    offer(true);

    await expect(hotUpdater(options).check()).resolves.toBe('required');
  });

  it('throws when the download fails', async () => {
    expect.assertions(1);

    offer(false, false);

    await expect(hotUpdater(options).check()).rejects.toThrow(
      'The update could not be downloaded',
    );
  });

  it('throws when the check itself fails', async () => {
    expect.assertions(1);

    mockClient.checkForUpdate.mockImplementation((input) => {
      (input as { onError: (error: Error) => void }).onError(
        new Error('offline'),
      );
      return Promise.resolve(null);
    });

    await expect(hotUpdater(options).check()).rejects.toThrow('offline');
  });

  it('has no expo-updates, which PostHog would load and crash on', () => {
    expect.assertions(1);

    expect(() => {
      jest.requireActual('expo-updates');
    }).toThrow('Cannot find module');
  });
});
