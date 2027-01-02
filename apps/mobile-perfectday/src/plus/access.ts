import { OfflineError } from '@shared/services';
import { now } from '@shared/time';
import { isPlusOn } from '@/rules/access';
import { hasStore, services } from '@/services';
import { useDay } from '@/store/store';

/** What Plus is called at the store. */
const PLUS = 'plus';

/** Reports what went wrong with the store, unless the phone was only offline. */
export const reportStore = (error: unknown): void => {
  if (!(error instanceof OfflineError)) {
    services.errors.capture(error);
  }
};

/** Asks the store again. Without an answer, the last one stands. */
export const refreshPlus = async (): Promise<void> => {
  if (!hasStore) {
    return;
  }

  try {
    const subscription = await services.purchases.getSubscription(PLUS);

    useDay.getState().actions.rememberPlus(subscription, now());
  } catch (error) {
    reportStore(error);
  }
};

/** Everything is open in a build without a store, since nobody could pay there. */
export const getIsPlus = (): boolean =>
  !hasStore || isPlusOn(useDay.getState().plus, now());

export const useIsPlus = (): boolean => {
  const plus = useDay((state) => state.plus);

  return !hasStore || isPlusOn(plus, now());
};
