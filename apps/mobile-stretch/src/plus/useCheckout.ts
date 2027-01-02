import { type Package } from '@shared/services';
import { now } from '@shared/time';
import { useCallback, useRef, useState } from 'react';
import { getAccess, refreshAccess } from '@/access';
import { track } from '@/analytics';
import { type Routes } from '@/navigation/routes';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { getPlan } from './getPlan';
import { reportStore } from './reportStore';
import { getPayment } from './usePayment';

export type CheckoutStatus =
  | 'buying'
  | 'cancelled'
  | 'failed'
  | 'idle'
  | 'notFound'
  | 'restoreFailed'
  | 'restoring';

type Trigger = Routes['Offer']['trigger'];

/** Outlives this screen, because the store can take days. */
const remember = (payment: { isPaid?: boolean } = {}): void => {
  useStretch
    .getState()
    .actions.rememberPayment({ ...payment, startedAt: now() });
};

const buyItem = async (
  item: Package,
  trigger: Trigger,
): Promise<CheckoutStatus> => {
  if (getPayment()) {
    return 'idle';
  }

  const sale = { plan: getPlan(item), trigger };

  track('purchase_started', sale);

  try {
    const result = await services.purchases.purchase(item.id);

    if (result !== 'purchased') {
      track(`purchase_${result}`, sale);

      if (result === 'cancelled') {
        return result;
      }

      // Waits for a bank, a parent, or cash.
      remember();

      return 'idle';
    }
  } catch (error) {
    reportStore(error);
    track('purchase_failed', sale);
    // The store can fail after it took the payment.
    await refreshAccess();

    return getAccess().isPlus ? 'idle' : 'failed';
  }

  track(item.trialDays ? 'trial_started' : 'purchase_finished', sale);
  // The store can't always say at once that Oddquest+ is on.
  remember({ isPaid: true });
  await refreshAccess();

  return 'idle';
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

  return { buy, restore, status };
};
