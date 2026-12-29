import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { type HostInstance } from 'react-native';
import { useTextSize } from './useTextSize';

/** Rounding makes a word that fits exactly look a little wider than its line. */
const SLACK = 1;
/** Below this a word would be too small to read, and breaking it is better. */
const LEAST = 0.4;

/** What a line never breaks inside: words, and the parts of "quietest-looking". */
export const splitWords = (title: string): string[] =>
  title.split(/[\n ]|(?<=[-–—])/u);

const getWidth = (view: HostInstance | null): number => {
  let found = 0;

  // It answers at once, before anything is drawn.
  view?.measure((_x, _y, width) => {
    found = width;
  });

  return found;
};

/**
Measures the longest word of a text against the line it is on, and gives the
share of its size at which that word fits.
*/
export const useWholeWords = (title: string, fontSize: number) => {
  const { fontScale, width } = useTextSize();
  const textRef = useRef<HostInstance>(null);
  const wordsRef = useRef<HostInstance>(null);
  const key = [title, fontSize, fontScale, width].join('|');
  const [fitted, setFitted] = useState({ key, share: 1 });
  const share = fitted.key === key ? fitted.share : 1;

  const check = useCallback(() => {
    const line = getWidth(textRef.current);
    const word = getWidth(wordsRef.current);

    if (line > 0 && word > line + SLACK && share > LEAST) {
      setFitted({ key, share: Math.max(LEAST, (share * line) / word) });
    }
  }, [key, share]);

  useLayoutEffect(check, [check]);

  return { check, share, textRef, wordsRef };
};
