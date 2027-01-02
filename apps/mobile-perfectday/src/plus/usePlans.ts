import { type Package } from '@shared/services';
import { useCallback, useEffect, useState } from 'react';
import { services } from '@/services';
import { reportStore } from './access';

type Status = 'loading' | 'ready' | 'unreachable';

/** In the order they are shown. */
const PERIODS = ['year', 'month', 'lifetime'] as const;

const load = async (): Promise<Package[]> => {
  try {
    const all = await services.purchases.getPackages();

    return PERIODS.flatMap(
      (period) => all.find((item) => item.period === period) ?? [],
    );
  } catch (error) {
    reportStore(error);

    return [];
  }
};

/** What the store sells, with its own prices. */
export const usePlans = (): {
  plans: Package[];
  retry: () => void;
  status: Status;
} => {
  const [attempt, setAttempt] = useState(0);
  const [plans, setPlans] = useState<Package[]>([]);
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    const turn = { isOver: false };

    const show = async (): Promise<void> => {
      const found = await load();

      if (turn.isOver) {
        return;
      }

      setPlans(found);
      setStatus(found.length > 0 ? 'ready' : 'unreachable');
    };

    void show();

    return () => {
      turn.isOver = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((count) => count + 1);
  }, []);

  return { plans, retry, status };
};
