import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from '../useReducedMotion';

const listeners = new Set<(isReduced: boolean) => void>();

const setPhone = (isReduced: boolean) => {
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(isReduced);
  jest
    .spyOn(AccessibilityInfo, 'addEventListener')
    .mockImplementation((_name, listener) => {
      const handler = listener as (isReduced: boolean) => void;
      listeners.add(handler);
      return {
        remove: () => {
          listeners.delete(handler);
        },
      };
    });
};

const changePhone = async (isReduced: boolean) => {
  await act(() => {
    for (const listener of listeners) listener(isReduced);
  });
};

describe('useReducedMotion', () => {
  afterEach(() => {
    listeners.clear();
  });

  it('reads the phone setting and changes with it', async () => {
    setPhone(true);
    const { result } = await renderHook(() => useReducedMotion());

    expect(result.current).toBe(true);

    await changePhone(false);

    expect(result.current).toBe(false);
  });

  it('starts from the last known setting on later screens', async () => {
    setPhone(true);
    const { unmount } = await renderHook(() => useReducedMotion());
    await unmount();
    const renders: boolean[] = [];
    await renderHook(() => {
      renders.push(useReducedMotion());
    });

    expect(renders).not.toContain(false);
  });

  it('stops listening when the screen closes', async () => {
    setPhone(false);
    const { unmount } = await renderHook(() => useReducedMotion());

    expect(listeners.size).toBe(1);

    await unmount();

    expect(listeners.size).toBe(0);
  });
});
