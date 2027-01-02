import { type Package } from '@shared/services';
import { useCallback, useRef, useState } from 'react';
import { turnOnReminders } from '@/reminders/reminders';
import { services } from '@/services';
import { announce } from '@/ui/announce';
import { getIsPlus, refreshPlus, reportStore } from './access';

const texts = {
  failed:
    'The store could not finish this. Nothing was charged as far as we know.',
  nothing: 'The store found no earlier purchase for this account.',
  pending:
    'The payment waits for an approval. Plus opens as soon as it’s there.',
} as const;

const pay = async (plan: Package): Promise<string | undefined> => {
  try {
    const result = await services.purchases.purchase(plan.id);

    if (result === 'pending') {
      return texts.pending;
    }
  } catch (error) {
    reportStore(error);
    // The store can fail after it took the payment, so it is asked once more.
    await refreshPlus();

    return getIsPlus() ? undefined : texts.failed;
  }

  await refreshPlus();

  // The reminder before the free time ends was promised on the same page.
  if (getIsPlus() && plan.trialDays !== undefined) {
    await turnOnReminders();
  }

  return undefined;
};

const bringBack = async (): Promise<string | undefined> => {
  try {
    await services.purchases.restore();
  } catch (error) {
    reportStore(error);

    return texts.failed;
  }

  await refreshPlus();

  return getIsPlus() ? undefined : texts.nothing;
};

/** Buys and restores, one at a time however fast someone taps. */
export const useCheckout = () => {
  const busyRef = useRef(false);
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const release = useCallback(() => {
    busyRef.current = false;
  }, []);

  const run = useCallback(
    async (task: () => Promise<string | undefined>) => {
      if (busyRef.current) {
        return;
      }

      busyRef.current = true;
      setIsBusy(true);
      setProblem(undefined);

      const text = await task();

      setProblem(text);
      setIsBusy(false);
      release();

      if (text !== undefined) {
        announce(text);
      }
    },
    [release],
  );

  const buy = useCallback((plan: Package) => run(() => pay(plan)), [run]);
  const restore = useCallback(() => run(bringBack), [run]);

  return { buy, isBusy, problem, restore };
};
