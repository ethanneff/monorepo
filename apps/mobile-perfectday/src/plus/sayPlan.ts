import { type Package } from '@shared/services';

/** A month as stores count it, which is the shortest one there is. */
const MONTH = 28;

const sayTrial = (days: number): string =>
  days >= MONTH && days <= MONTH + 3 ? 'month' : `${days} days`;

/** The words of a plan. Every price comes from the store. */
export const sayPlan = ({
  period,
  price,
  trialDays,
}: Package): { action: string; detail: string; title: string } => {
  if (period === 'lifetime') {
    return {
      action: `Pay ${price} once`,
      detail: 'Pay once, and it stays',
      title: 'Lifetime',
    };
  }

  const title = period === 'year' ? 'Yearly' : 'Monthly';
  const renews = `${price} every ${period} until you cancel`;

  return trialDays === undefined
    ? { action: `Get Plus for ${price}`, detail: renews, title }
    : {
        action: `Start my free ${sayTrial(trialDays)}`,
        detail: `First ${sayTrial(trialDays)} free, then ${renews}`,
        title,
      };
};
