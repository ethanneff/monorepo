import { NavigationContext } from '@react-navigation/native';
import { use, useCallback, useEffect, useRef } from 'react';

/** Also the second tap of a slow double tap comes within this. */
const FIRST_MS = 450;

/**
Takes the touches of a page that has only just appeared, as they were meant for
the one before it. A screen reader and scrolling are left alone, and nothing on
the page changes.
*/
export const useFirstMoment = (isNew = false): (() => boolean) => {
  const navigation = use(NavigationContext);
  const shownAtRef = useRef<number>(undefined);

  useEffect(() => {
    const start = () => {
      shownAtRef.current = performance.now();
    };

    start();

    // Going back shows a page that was here all along.
    return navigation?.addListener('focus', start);
  }, [isNew, navigation]);

  return useCallback(
    () =>
      shownAtRef.current === undefined ||
      performance.now() - shownAtRef.current < FIRST_MS,
    [],
  );
};
