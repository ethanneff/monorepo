import { beforeEach, describe, expect, it } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';
import { RevealContext } from '../reveal';
import { LARGEST_TEXT, makeReveal, noop, setTextSize } from '../testing';
import { useFirstFit } from '../useFirstFit';

/** Which of three versions shows, when the footer cuts the first `cut` of them. */
const find = async (cut: number) => {
  let left = cut;
  const cuts = () => {
    left -= 1;

    return left >= 0;
  };
  const wrapper = ({ children }: { readonly children: ReactNode }) =>
    createElement(
      RevealContext,
      { value: { ...makeReveal(), cuts } },
      children,
    );
  const { result } = await renderHook(() => useFirstFit(3), { wrapper });

  return result.current.version;
};

describe('the first version that fits', () => {
  beforeEach(() => {
    setTextSize(1);
  });

  it.each([
    [0, 0],
    [1, 1],
    [2, 2],
    [9, 2],
  ])('when the footer cuts %s of them, is %s', async (cut, version) => {
    await expect(find(cut)).resolves.toBe(version);
  });

  it('is a smaller one once a footer that grew cuts it', async () => {
    let isCut = false;
    let tell: () => void = noop;
    const cuts = () => {
      const was = isCut;
      isCut = false;

      return was;
    };
    const watch = (listener: () => void) => {
      tell = listener;

      return noop;
    };
    const { result } = await renderHook(() => useFirstFit(3), {
      wrapper: ({ children }: { readonly children: ReactNode }) =>
        createElement(
          RevealContext,
          { value: { ...makeReveal(), cuts, watch } },
          children,
        ),
    });

    expect(result.current.version).toBe(0);

    isCut = true;
    await act(() => {
      tell();
    });

    expect(result.current.version).toBe(1);
  });

  it('is the whole one at large text, where the page scrolls', async () => {
    setTextSize(LARGEST_TEXT);

    await expect(find(9)).resolves.toBe(0);
  });
});
