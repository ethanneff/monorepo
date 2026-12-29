import { beforeEach, describe, expect, it } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { type HostInstance } from 'react-native';
import { setTextSize } from '../testing';
import { splitWords, useWholeWords } from '../useWholeWords';

type Answer = (x: number, y: number, width: number) => void;

const makeView = (width: () => number) =>
  Object.assign(Object.create(null) as HostInstance, {
    measure: (answer: Answer) => {
      answer(0, 0, width());
    },
  });

/** The share at which a word fits a line, when it is as wide as its size. */
const fit = async (line: number, word: number) => {
  let shown = 1;
  const { result } = await renderHook(() => {
    const words = useWholeWords('Something new', 32);

    shown = words.share;

    return words;
  });

  result.current.textRef.current = makeView(() => line);
  result.current.wordsRef.current = makeView(() => word * shown);
  await act(() => {
    result.current.check();
  });

  return result.current.share;
};

describe('whole words', () => {
  beforeEach(() => {
    setTextSize(1);
  });

  it('breaks only between words, and after a hyphen', () => {
    expect(splitWords('The quietest-looking door')).toStrictEqual([
      'The',
      'quietest-',
      'looking',
      'door',
    ]);
  });

  it('counts a date that is joined as one word', () => {
    const joined = `December${String.fromCodePoint(160)}27`;

    expect(splitWords(`Sunday, ${joined}`)).toStrictEqual(['Sunday,', joined]);
  });

  it('makes the text smaller until its longest word fits', async () => {
    await expect(fit(200, 250)).resolves.toBeCloseTo(0.796);
  });

  it.each([
    ['fits', 200],
    ['looks a little wider from adding up', 200.05],
  ])('leaves the size alone when the word %s', async (_how, word) => {
    await expect(fit(200, word)).resolves.toBe(1);
  });

  it('counts half a point, as Android then cuts the line', async () => {
    await expect(fit(312, 312.5)).resolves.toBeLessThan(1);
  });

  it('stays large enough to read', async () => {
    await expect(fit(20, 400)).resolves.toBe(0.4);
  });
});
