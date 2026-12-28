import { type Package } from '@shared/services';
import { useCallback, useRef, useState } from 'react';
import { getAccess, refreshAccess } from '@/access';
import { track } from '@/analytics';
import { type Routes } from '@/navigation/routes';
import { services } from '@/services';
import { getPlan } from './getPlan';
import { reportStore } from './reportStore';

export type CheckoutStatus =
  | 'buying'
  | 'cancelled'
  | 'failed'
  | 'idle'
  | 'notFound'
  /** Paid, and waiting for a bank, a parent, or cash. */
  | 'pending'
  | 'restoreFailed'
  | 'restoring'
  /** Bought, but the store can't say yet that Stretch+ is on. */
  | 'unconfirmed';

type Trigger = Routes['Offer']['trigger'];

const buyItem = async (
  item: Package,
  trigger: Trigger,
): Promise<CheckoutStatus> => {
  const sale = { plan: getPlan(item), trigger };

  track('purchase_started', sale);

  try {
    const result = await services.purchases.purchase(item.id);

    if (result !== 'purchased') {
      track(`purchase_${result}`, sale);

      return result;
    }
  } catch (error) {
    reportStore(error);
    track('purchase_failed', sale);
    // The store can fail after it took the payment.
    await refreshAccess();

    return getAccess().isPlus ? 'idle' : 'failed';
  }

  track(item.trialDays ? 'trial_started' : 'purchase_finished', sale);
  await refreshAccess();

  return getAccess().isPlus ? 'idle' : 'unconfirmed';
};

const restorePlan = async (items: Package[]): Promise<CheckoutStatus> => {
  try {
    await services.purchases.restore();
  } catch (error) {
    reportStore(error);

    return 'restoreFailed';
  }

  await refreshAccess();

  const { isPlus, subscription } = getAccess();
  const item = items.find(({ id }) => id === subscription.packageId);
  const plan = item ? getPlan(item) : 'year';

  track('restore_finished', { plan: isPlus ? plan : 'none' });

  return isPlus ? 'idle' : 'notFound';
};

/** Buys and restores, one at a time however fast someone taps. */
export const useCheckout = (trigger: Trigger) => {
  const busyRef = useRef(false);
  const [status, setStatus] = useState<CheckoutStatus>('idle');

  const release = useCallback(() => {
    busyRef.current = false;
  }, []);

  const run = useCallback(
    async (
      during: CheckoutStatus,
      task: () => Promise<CheckoutStatus>,
    ): Promise<void> => {
      if (busyRef.current) {
        return;
      }

      busyRef.current = true;
      setStatus(during);
      setStatus(await task());
      release();
    },
    [release],
  );

  const buy = useCallback(
    (item: Package) => run('buying', () => buyItem(item, trigger)),
    [run, trigger],
  );

  const restore = useCallback(
    (items: Package[]) => run('restoring', () => restorePlan(items)),
    [run],
  );

  /** Asks the store whether a finished purchase is on by now. */
  const check = useCallback(
    () =>
      run('buying', async () => {
        await refreshAccess();

        return getAccess().isPlus ? 'idle' : 'unconfirmed';
      }),
    [run],
  );

  return { buy, check, restore, status };
};
