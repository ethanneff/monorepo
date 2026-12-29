import { describe, expect, it, jest } from '@jest/globals';
import PostHog from 'posthog-react-native';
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
};

jest.mock('posthog-react-native', () => ({
  __esModule: true,
  default: jest.fn(() => mockClient),
  PostHogPersistedProperty: {
    DeviceId: 'device_id',
    InstalledAppBuild: 'installed_app_build',
    InstalledAppVersion: 'installed_app_version',
    OptedOut: 'opted_out',
  },
}));

const started = () => {
  const provider = posthog({ key: 'phc_1' });
  void provider.start?.();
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
      expect.objectContaining({ captureAppLifecycleEvents: true }),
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
});
