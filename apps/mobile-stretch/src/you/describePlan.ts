import { type Subscription } from '@shared/services';
import { getDay } from '@shared/time';

type Input = {
  now: number;
  /** What the plan costs, as the store writes it. */
  price?: string;
  /** Missing when the store did not answer. */
  subscription?: Subscription;
};

/** "January 11", or "January 11, 2027" in another year. */
const formatDate = (time: number, now: number): string => {
  const day = getDay(time);

  return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
    year: day.slice(0, 4) === getDay(now).slice(0, 4) ? undefined : 'numeric',
  });
};

const FAILED = 'Your last payment didn’t go through';

const UNKNOWN = 'We can’t check right now';

/** Oddquest+ in a few words. A plan that is not active is free, whatever its dates. */
export const describePlan = ({ now, price, subscription }: Input): string => {
  if (!subscription) {
    return UNKNOWN;
  }

  const { endsAt, isActive, isRefunded, isTrial, paymentFailed, willRenew } =
    subscription;

  if (paymentFailed) {
    return `${isActive ? 'On for now' : 'Free'}. ${FAILED}`;
  }

  if (!isActive) {
    return isRefunded ? 'Free. Your last payment was refunded' : 'Free';
  }

  if (endsAt === undefined) {
    return 'On';
  }

  if (endsAt <= now) {
    return UNKNOWN;
  }

  const date = formatDate(endsAt, now);

  if (!willRenew) {
    return `Ends on ${date}`;
  }

  if (isTrial) {
    return price
      ? `Trial, then ${price} on ${date}`
      : `Trial, renews on ${date}`;
  }

  return `Renews on ${date}`;
};
