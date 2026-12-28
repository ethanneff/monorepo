import { type Subscription } from '@shared/services';
import { getDay } from '@/rules/days';

type Input = {
  now: number;
  /** What the plan costs, as the store writes it. */
  price?: string;
  /** Missing when the store did not answer. */
  subscription?: Subscription;
};

/** "January 11", or "January 11, 2027" in another year. */
export const formatDate = (time: number, now: number): string =>
  new Date(time).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year:
      getDay(time).slice(0, 4) === getDay(now).slice(0, 4)
        ? undefined
        : 'numeric',
  });

const UNKNOWN = 'We can’t check right now';

/** Stretch+ in a few words. A plan that is not active is free, whatever its dates. */
export const describePlan = ({ now, price, subscription }: Input): string => {
  if (!subscription) {
    return UNKNOWN;
  }

  const { endsAt, isActive, isTrial, willRenew } = subscription;

  if (!isActive) {
    return 'Free';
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
