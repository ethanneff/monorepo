import { useCallback, useState } from 'react';
import { announce } from '@/ui/announce';
import { explain } from './problems';

/** Runs one thing at a time, and says what went wrong. */
export const useTask = (): {
  isBusy: boolean;
  problem?: string;
  run: (task: () => Promise<void>) => void;
} => {
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const run = useCallback((task: () => Promise<void>) => {
    const work = async (): Promise<void> => {
      setIsBusy(true);
      setProblem(undefined);

      try {
        await task();
      } catch (error) {
        const text = explain(error);

        setProblem(text);
        announce(text);
      } finally {
        setIsBusy(false);
      }
    };

    void work();
  }, []);

  return { isBusy, problem, run };
};
