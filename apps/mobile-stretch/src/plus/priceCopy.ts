import { type IconName } from '@shared/components';
import { type Package } from '@shared/services';
import { planTrialReminder } from '@/reminders/plan';
import { addDays, getDay } from '@/rules/days';
import { formatDay } from '@/ui/formatDay';

type PlanCopy = {
  action: string;
  /** A yearly price by the month. Shown small, beside the full price. */
  perMonth?: string;
  /** What it costs, and when. `CANCEL` follows it. */
  terms: string;
  title: string;
};

type Step = { detail: string; icon: IconName; title: string };

export const CANCEL = 'Cancel anytime in Settings.';

const MONTHS = 12;

/** Rounded up, so it never sounds cheaper than it is. */
const getPerMonth = ({ amount, currency }: Package): string => {
  const format = new Intl.NumberFormat([], { currency, style: 'currency' });
  const { maximumFractionDigits = 2 } = format.resolvedOptions();
  const unit = 10 ** maximumFractionDigits;
  // Dividing can leave a trace that would round a whole number up.
  const share = Math.ceil(Number(((amount * unit) / MONTHS).toFixed(4)));

  return `about ${format.format(share / unit)}/month`;
};

const getTitle = ({ period, trialDays }: Package): string => {
  const name = period === 'year' ? 'Yearly' : 'Monthly';

  return trialDays ? `${name}, after ${trialDays} free days` : name;
};

/** Every price comes from the store. */
export const getPlanCopy = (item: Package): PlanCopy => {
  const { period, price, trialDays } = item;

  return {
    action: trialDays ? `Try ${trialDays} days free` : 'Subscribe',
    ...(period === 'year' && { perMonth: getPerMonth(item) }),
    terms: trialDays
      ? `${trialDays} days free, then ${price} a ${period}.`
      : `${price} a ${period}, renewed every ${period}.`,
    title: getTitle(item),
  };
};

/** What happens in a trial, and when. Nothing for a plan without one. */
export const getTrialSteps = ({
  canRemind,
  item: { period, price, trialDays },
  now,
}: {
  /** Whether the phone may show notifications. */
  canRemind: boolean;
  item: Package;
  now: number;
}): Step[] => {
  if (!trialDays) {
    return [];
  }

  const end = new Date(now);

  end.setDate(end.getDate() + trialDays);

  const reminder = planTrialReminder({
    now,
    subscription: {
      endsAt: end.getTime(),
      isActive: true,
      isTrial: true,
      willRenew: true,
    },
  });

  return [
    {
      detail: 'All of Stretch+ opens. You pay nothing.',
      icon: 'lock-open-outline',
      title: 'Today',
    },
    ...(reminder
      ? [
          {
            detail: canRemind
              ? 'We remind you that the trial is ending.'
              : 'We can remind you, once you turn on notifications.',
            icon: 'bell-outline',
            title: formatDay(getDay(reminder.at)),
          } as const,
        ]
      : []),
    {
      detail: `You pay ${price} for the ${period}, unless you cancelled at least a day before.`,
      icon: 'credit-card-outline',
      title: formatDay(addDays(getDay(now), trialDays)),
    },
  ];
};
