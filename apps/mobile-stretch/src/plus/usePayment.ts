import { now } from '@shared/time';
import { getAccess, useAccess } from '@/access';
import { isWaiting, type Payment } from '@/rules/payment';
import { useStretch } from '@/store/store';

const find = (
  payment: Payment | undefined,
  isPlus: boolean,
): Payment | undefined =>
  payment && !isPlus && isWaiting(payment, now()) ? payment : undefined;

/** The payment that Oddquest+ still waits for, so nobody pays twice. */
export const getPayment = (): Payment | undefined =>
  find(useStretch.getState().payment, getAccess().isPlus);

export const usePayment = (): Payment | undefined => {
  const { isPlus } = useAccess();

  return find(
    useStretch(({ payment }) => payment),
    isPlus,
  );
};
