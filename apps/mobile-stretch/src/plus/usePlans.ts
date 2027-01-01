import { type Package } from '@shared/services';
import { useCallback, useEffect, useState } from 'react';
import { services } from '@/services';
import { reportStore } from './reportStore';

export type Plans = {
  items: Package[];
  /** Asks the store again. */
  retry: () => void;
  /**
  `waiting` after a second, and `slow` after eight. A late answer still counts.
  `unreachable` when the store refused or has nothing to sell.
  */
  status: 'loading' | 'ready' | 'slow' | 'unreachable' | 'waiting';
};

const WAIT_MS = 1000;
const SLOW_MS = 8000;

/** The yearly plan first, then the monthly one. */
const pickPlans = (packages: Package[]): Package[] =>
  (['year', 'month'] as const).flatMap(
    (period) => packages.find((item) => item.period === period) ?? [],
  );

export const usePlans = (): Plans => {
  const [attempt, setAttempt] = useState(0);
  const [items, setItems] = useState<Package[]>([]);
  const [status, setStatus] = useState<Plans['status']>('loading');

  useEffect(() => {
    let isCurrent = true;
    const wait = setTimeout(() => {
      setStatus('waiting');
    }, WAIT_MS);
    const slow = setTimeout(() => {
      setStatus('slow');
    }, SLOW_MS);

    const stop = (): void => {
      isCurrent = false;
      clearTimeout(wait);
      clearTimeout(slow);
    };

    const load = async (): Promise<void> => {
      let found: Package[] = [];

      try {
        found = pickPlans(await services.purchases.getPackages());
      } catch (error) {
        reportStore(error);
      }

      if (!isCurrent) {
        return;
      }

      stop();
      setItems(found);
      setStatus(found.length > 0 ? 'ready' : 'unreachable');
    };

    void load();

    return stop;
  }, [attempt]);

  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((count) => count + 1);
  }, []);

  return { items, retry, status };
};
