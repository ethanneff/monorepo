import { describe, expect, it, jest } from '@jest/globals';
import PostHog from 'posthog-react-native';
import { createMMKV } from 'react-native-mmkv';
import { type AnalyticsProvider } from '../../types';
import { posthog } from '../posthog';

const mockClient = {
  capture: jest.fn(),
  getAnonymousId: jest.fn(() => 'anonymous'),
  getDistinctId: jest.fn(() => '1'),
  identify: jest.fn(),
  optIn: jest.fn(() => Promise.resolve()),
  optOut: jest.fn(() => Promise.resolve()),
  ready: jest.fn(() => Promise.resolve()),
  reset: jest.fn<(keep: string[]) => void>(),
  screen: jest.fn<(name: string) => Promise<void>>(() => Promise.resolve()),
  setPersistedProperty: jest.fn(),
};

jest.mock('posthog-react-native', () => ({
  __esModule: true,
  default: jest.fn(() => mockClient),
  PostHogPersistedProperty: {
    DeviceId: 'device_id',
    InstalledAppBuild: 'installed_app_build',
    InstalledAppVersion: 'installed_app_version',
    OptedOut: 'opted_out',
    Queue: 'queue',
  },
}));

const started = () => {
  const provider = posthog({ key: 'phc_1' });
  void provider.start?.();
  return provider;
};

const getUserId = async (provider: AnalyticsProvider) => provider.getUserId?.();

const startedOff = async () => {
  const provider = posthog({ key: 'phc_1' });
  await provider.setEnabled(false);
  await provider.start?.();
  return provider;
};

describe('posthog', () => {
  it('does not create a client until start', () => {
    expect.assertions(2);

    const provider = posthog({ key: 'phc_1' });

    expect(PostHog).not.toHaveBeenCalled();

    void provider.start?.();

    expect(PostHog).toHaveBeenCalledWith(
      'phc_1',
      expect.objectContaining({
        captureAppLifecycleEvents: true,
        disableRemoteFeatureFlags: true,
        preloadFeatureFlags: false,
      }),
    );
  });

  it('tracks events and screens', async () => {
    expect.assertions(2);

    const provider = started();

    await provider.track('done', { ok: true });
    await provider.screen('Home');

    expect(mockClient.capture).toHaveBeenCalledWith('done', { ok: true });
    expect(mockClient.screen).toHaveBeenCalledWith('Home');
  });

  it('identifies by id only', async () => {
    expect.assertions(1);

    await started().identify?.({ email: 'a@b.c', id: '1' });

    expect(mockClient.identify).toHaveBeenCalledWith('1');
  });

  it('opts out and back in with setEnabled', async () => {
    expect.assertions(3);

    const provider = started();

    await provider.setEnabled(false);

    expect(mockClient.optOut).toHaveBeenCalledTimes(1);
    expect(mockClient.optIn).not.toHaveBeenCalled();

    await provider.setEnabled(true);

    expect(mockClient.optIn).toHaveBeenCalledTimes(1);
  });

  it('drops what still waits to be sent when someone opts out', async () => {
    const provider = started();

    await provider.track('done');
    await provider.setEnabled(false);

    expect(mockClient.setPersistedProperty).toHaveBeenCalledWith('queue', null);

    mockClient.setPersistedProperty.mockClear();
    await provider.setEnabled(true);

    expect(mockClient.setPersistedProperty).not.toHaveBeenCalled();
  });

  it('keeps an opt-out and the installed version when the user signs out', async () => {
    expect.assertions(1);

    await started().reset?.();

    expect(mockClient.reset).toHaveBeenCalledWith([
      'opted_out',
      'installed_app_build',
      'installed_app_version',
      'device_id',
    ]);
  });

  it('keeps the same anonymous ID on a signed-out launch', async () => {
    expect.assertions(1);

    mockClient.getDistinctId.mockReturnValueOnce('anonymous');

    await started().reset?.();

    expect(mockClient.reset).not.toHaveBeenCalled();
  });

  describe('when it is off before start', () => {
    it('contacts nobody, whoever signs in', async () => {
      expect.assertions(2);

      const provider = await startedOff();
      await provider.identify?.({ id: '1' });
      await provider.track('done');

      expect(PostHog).not.toHaveBeenCalled();
      await expect(getUserId(provider)).resolves.toBeUndefined();
    });

    it('starts once it is turned on, as the person who signed in', async () => {
      expect.assertions(4);

      const provider = await startedOff();
      await provider.identify?.({ id: '1' });
      await provider.setEnabled(true);
      await provider.setEnabled(true);

      expect(PostHog).toHaveBeenCalledTimes(1);
      expect(mockClient.identify).toHaveBeenCalledWith('1');
      expect(mockClient.optIn.mock.invocationCallOrder[0]).toBeLessThan(
        mockClient.identify.mock.invocationCallOrder[0],
      );
      await expect(getUserId(provider)).resolves.toBe('1');
    });

    it('forgets who signed out meanwhile', async () => {
      expect.assertions(1);

      const provider = await startedOff();
      await provider.reset?.();
      await provider.setEnabled(true);

      expect(mockClient.reset).toHaveBeenCalledTimes(1);
    });

    it('waits for start when it is turned back on first', async () => {
      expect.assertions(2);

      const provider = posthog({ key: 'phc_1' });
      await provider.setEnabled(true);

      expect(PostHog).not.toHaveBeenCalled();

      await provider.start?.();

      expect(mockClient.optIn).toHaveBeenCalledTimes(1);
    });
  });

  describe('forget', () => {
    it('stops, drops what waits, and takes new IDs', async () => {
      expect.assertions(4);

      const provider = started();
      await provider.forget?.();

      expect(mockClient.optOut).toHaveBeenCalledTimes(1);
      expect(mockClient.reset).toHaveBeenCalledWith(['opted_out']);
      expect(mockClient.setPersistedProperty).toHaveBeenCalledWith(
        'queue',
        null,
      );
      await expect(getUserId(provider)).resolves.toBeUndefined();
    });

    it('also forgets what an earlier launch saved, and contacts nobody', async () => {
      expect.assertions(2);

      const storage = createMMKV({ id: 'posthog' });
      storage.set('ids', 'old');
      const provider = posthog({ canForget: true, key: 'phc_1' });
      await provider.setEnabled(false);
      await provider.start?.();
      await provider.forget?.();

      expect(storage.getString('ids')).toBeUndefined();
      expect(PostHog).not.toHaveBeenCalled();
    });

    it('saves in its own place only for an app that asks for it', () => {
      expect.assertions(2);

      started();

      expect(jest.mocked(PostHog).mock.lastCall?.[1]).not.toHaveProperty(
        'customStorage',
      );

      void posthog({ canForget: true, key: 'phc_1' }).start?.();
      const saved = jest.mocked(PostHog).mock.lastCall?.[1]?.customStorage;
      void saved?.setItem('ids', 'new');

      expect(saved?.getItem('ids')).toBe('new');
    });
  });

  it('gives no user ID after an opt-out', async () => {
    expect.assertions(2);

    const provider = started();

    await expect(getUserId(provider)).resolves.toBe('1');

    await provider.setEnabled(false);

    await expect(getUserId(provider)).resolves.toBeUndefined();
  });
});
