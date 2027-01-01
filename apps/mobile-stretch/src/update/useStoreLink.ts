import { useCallback } from 'react';
import { Linking } from 'react-native';
import { storeTitle } from '@/plus/storeName';
import { usePageProblem } from '@/ui/usePageProblem';

/** Opens Oddquest's page in the store, or says how to get there. */
export const useStoreLink = (
  url: string,
): { openStore: () => void; problem?: string } => {
  const { clearProblem, problem, showProblem } = usePageProblem();

  const openStore = useCallback(async () => {
    try {
      await Linking.openURL(url);
      clearProblem();
    } catch {
      showProblem(
        `${storeTitle} didn’t open. Open it yourself, and search for Oddquest.`,
      );
    }
  }, [clearProblem, showProblem, url]);

  return {
    openStore: () => {
      void openStore();
    },
    problem,
  };
};
