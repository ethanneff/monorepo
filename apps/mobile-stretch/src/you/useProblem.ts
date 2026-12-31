import { useCallback } from 'react';
import { Keyboard } from 'react-native';
import { usePageProblem } from '@/ui/usePageProblem';
import { useTextSize } from '@/ui/useTextSize';

/** What went wrong, under a field. At large text the keyboard would hide it. */
export const useProblem = () => {
  const { isLarge } = useTextSize();
  const { clearProblem, problem, showProblem: show } = usePageProblem();

  const showProblem = useCallback(
    (text: string) => {
      show(text);

      if (isLarge) {
        Keyboard.dismiss();
      }
    },
    [isLarge, show],
  );

  return { clearProblem, problem, showProblem };
};
