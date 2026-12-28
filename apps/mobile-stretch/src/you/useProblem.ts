import { useCallback, useState } from 'react';
import { Keyboard } from 'react-native';
import { useTextSize } from '@/ui/useTextSize';

/** What went wrong, under a field. At large text the keyboard would hide it. */
export const useProblem = () => {
  const { isLarge } = useTextSize();
  const [problem, setProblem] = useState<string>();

  const showProblem = useCallback(
    (text: string) => {
      setProblem(text);

      if (isLarge) {
        Keyboard.dismiss();
      }
    },
    [isLarge],
  );

  const clearProblem = useCallback(() => {
    setProblem(undefined);
  }, []);

  return { clearProblem, problem, showProblem };
};
