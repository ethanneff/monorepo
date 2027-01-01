import { type IconName } from '@shared/components';
import { type Package } from '@shared/services';
import { getLocal, getTimeAt } from '@/clock';
import { planTrialReminder } from '@/reminders/plan';
import { addDays, getDay } from '@/rules/days';
import { formatDay } from '@/ui/formatDay';
import { icons } from '@/ui/icons';
import { getCancelPlace, getCancelTime } from './storeName';

type PlanCopy = {
  action: string;
  /** A yearly price by the month. Shown small, beside the full price. */
  perMonth?: string;
  /** When it renews, and where to cancel. */
  renewal: string;
  /** All of it in one sentence, for where `renewal` stands further away. */
  short: string;
  /** What it costs. `renewal` follows it. */
  terms: string;
  title: string;
};

type Step = { detail: string; icon: IconName; title: string };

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

/** Every price comes from the store. */
export const getPlanCopy = (item: Package): PlanCopy => {
  const { period, price, trialDays } = item;
  const title = period === 'year' ? 'Yearly' : 'Monthly';
  const free = trialDays ? `${trialDays} days free, then ` : '';

  return {
    action: trialDays ? `Try ${trialDays} days free` : 'Subscribe',
    ...(period === 'year' && { perMonth: getPerMonth(item) }),
    renewal: `Renews ${title.toLowerCase()} until you cancel in ${getCancelPlace()}.`,
    short: `${free}${price} every ${period} until you cancel.`,
    terms: `${free}${price} a ${period}.`,
    title,
  };
};

const getReminderStep = (canRemind: boolean, hasPlanFailed: boolean) => {
  if (!canRemind) return 'We can remind you, once you turn on notifications.';

  return hasPlanFailed
    ? 'We’ll try to remind you. Your phone didn’t take our last reminder.'
    : 'We remind you that the trial is ending.';
};

/** What happens in a trial, and when. Nothing for a plan without one. */
export const getTrialSteps = ({
  canRemind,
  hasPlanFailed = false,
  item: { period, price, trialDays },
  now,
}: {
  /** Whether the phone may show notifications. */
  canRemind: boolean;
  /** Whether it allowed them, and still did not take the last one. */
  hasPlanFailed?: boolean;
  item: Package;
  now: number;
}): Step[] => {
  if (!trialDays) {
    return [];
  }

  const { day: today, ...clock } = getLocal(now);
  const end = addDays(today, trialDays);

  const reminder = planTrialReminder({
    now,
    subscription: {
      endsAt: getTimeAt(end, clock),
      isActive: true,
      isTrial: true,
      willRenew: true,
    },
  });

  return [
    {
      detail: 'All of Oddquest+ opens. You pay nothing.',
      icon: icons.opened,
      title: 'Today',
    },
    ...(reminder
      ? [
          {
            detail: getReminderStep(canRemind, hasPlanFailed),
            icon: icons.reminder,
            title: formatDay(getDay(reminder.at)),
          } as const,
        ]
      : []),
    {
      detail: `You pay ${price} for the ${period}, unless you cancel ${getCancelTime()}.`,
      icon: icons.payment,
      title: formatDay(end),
    },
  ];
};
