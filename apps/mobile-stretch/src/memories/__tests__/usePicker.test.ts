import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { launchCameraAsync, launchImageLibraryAsync } from 'expo-image-picker';
import { usePicker } from '../usePicker';

const chosen = {
  assets: [{ height: 1, uri: 'file:///phone/a.jpg', width: 1 }],
  canceled: false as const,
};

describe('usePicker', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([
    ['take', launchCameraAsync],
    ['choose', launchImageLibraryAsync],
  ] as const)('opens once for two quick taps on %s', async (name, launch) => {
    const onPicked = jest.fn();

    jest.mocked(launch).mockResolvedValue(chosen);

    const { result } = await renderHook(() => usePicker(onPicked));

    await act(async () => {
      result.current[name]();
      result.current[name]();
      await Promise.resolve();
    });

    expect(launch).toHaveBeenCalledTimes(1);
    expect(onPicked.mock.calls).toStrictEqual([['file:///phone/a.jpg']]);

    await act(async () => {
      result.current[name]();
      await Promise.resolve();
    });

    expect(launch).toHaveBeenCalledTimes(2);
  });
});
