import { useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { storeTitle } from '@/plus/storeName';

/** Opens Oddquest's page in the store, or says how to get there. */
export const useStoreLink = (
  url: string,
): { openStore: () => void; problem?: string } => {
  const [problem, setProblem] = useState<string>();

  const openStore = useCallback(async () => {
    try {
      await Linking.openURL(url);
      setProblem(undefined);
    } catch {
      setProblem(
        `${storeTitle} didn’t open. Open it yourself, and search for Oddquest.`,
      );
    }
  }, [url]);

  return {
    openStore: () => {
      void openStore();
    },
    problem,
  };
};
