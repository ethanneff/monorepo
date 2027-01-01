import { useCallback, useEffect, useRef, useState } from 'react';

/** Long enough to see that a problem went away before it came back. */
export const AGAIN_MS = 300;

/**
What went wrong on a page. One that comes back is gone for a moment first, so each
try shows, and `Notice` and `Field` read it out again. `hasProblem` stays true then.
*/
export const usePageProblem = <Problem = string>() => {
  const [failure, setFailure] = useState<Problem>();
  const [isHidden, setIsHidden] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** When it was last on the screen, or `Infinity` while it is. */
  const seenAtRef = useRef(-Infinity);
  const isShown = failure !== undefined && !isHidden;

  useEffect(() => {
    if (!isShown) return undefined;

    seenAtRef.current = Infinity;

    return () => {
      seenAtRef.current = performance.now();
    };
  }, [isShown]);

  useEffect(
    () => () => {
      clearTimeout(timerRef.current);
    },
    [],
  );

  const showProblem = useCallback((problem: Problem) => {
    const since = performance.now() - seenAtRef.current;

    clearTimeout(timerRef.current);
    setFailure(() => problem);
    setIsHidden(since < AGAIN_MS);

    if (since < AGAIN_MS) {
      timerRef.current = setTimeout(
        () => {
          setIsHidden(false);
        },
        AGAIN_MS - Math.max(0, since),
      );
    }
  }, []);

  const clearProblem = useCallback(() => {
    clearTimeout(timerRef.current);
    setFailure(undefined);
    setIsHidden(false);
  }, []);

  return {
    clearProblem,
    hasProblem: failure !== undefined,
    problem: isShown ? failure : undefined,
    showProblem,
  };
};
