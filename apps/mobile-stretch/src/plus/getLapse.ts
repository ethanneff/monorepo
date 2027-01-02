import { getDay } from '@shared/time';
import { type StretchState } from '@/store/types';

export type Lapse =
  /** The person let a free trial end. */
  | { endedOn?: string; kind: 'plan' }
  /** The store could not take the money, and may still try again. */
  | { kind: 'payment'; wasTrial: boolean }
  /** The store gave the money back. */
  | { kind: 'refund' }
  /** Without a day when the paid time would have gone on. */
  | { kind: 'trial' };

/** How Oddquest+ ended for someone who had it, or nothing. */
export const getLapse = (
  access: StretchState['access'],
  now: number,
): Lapse | undefined => {
  const {
    endsAt,
    isActive = false,
    isRefunded = false,
    isTrial = false,
    paymentFailed = false,
  } = access?.subscription ?? {};

  if (!access || isActive || endsAt === undefined) {
    return undefined;
  }

  if (isRefunded) {
    return { kind: 'refund' };
  }

  if (endsAt > now) {
    return { kind: 'plan' };
  }

  // Without an answer from after the end, it may have renewed.
  if (access.checkedAt < endsAt) {
    return undefined;
  }

  if (paymentFailed) {
    return { kind: 'payment', wasTrial: isTrial };
  }

  return isTrial
    ? { kind: 'trial' }
    : { endedOn: getDay(endsAt), kind: 'plan' };
};
