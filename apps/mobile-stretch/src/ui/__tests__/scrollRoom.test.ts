import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { type KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { type Place } from '../usePlace';
import { useScrollRoom } from '../useScrollRoom';

jest.mock('../usePlace', () => ({
  usePlace: () => (_: unknown, handle: (place: Place) => void) => {
    handle({ end: 100, offset: 0, room: 500, top: 550 });
  },
}));

describe('a page that scrolls by itself', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    [false, 'glides'],
    [true, 'jumps'],
  ])('with Reduce Motion %s, %s', async (isReduced) => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(isReduced);

    const scrollTo = jest.fn();
    const { result } = await renderHook(() =>
      useScrollRoom({ covered: 0, paddingBottom: 0 }),
    );

    await act(async () => {
      await Promise.resolve();
    });
    result.current.scrollProperties.ref.current = {
      scrollTo,
    } as unknown as KeyboardAwareScrollViewRef;
    result.current.reveal.show(null);

    expect(scrollTo).toHaveBeenCalledWith({ animated: !isReduced, y: 116 });
  });
});
