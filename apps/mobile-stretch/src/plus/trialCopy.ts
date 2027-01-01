import { type Package } from '@shared/services';
import { formatDay } from '@/ui/formatDay';
import { icons } from '@/ui/icons';
import { type Fact } from './FactList';
import { type TrialGains } from './getTrialGains';
import { getCancelTime } from './storeName';
import { type Trial } from './useTrial';

const name = (number: number, one: string, many = `${one}s`): string =>
  number === 1 ? one : many;

/** The numbers that are more than nothing, each with its word. */
export const getStats = ({
  days,
  extras,
  journeyDays,
  memories,
}: TrialGains): { label: string; value: number }[] =>
  [
    { label: name(days, 'day'), value: days },
    { label: name(memories, 'memory', 'memories'), value: memories },
    { label: name(extras, 'extra'), value: extras },
    { label: name(journeyDays, 'journey day'), value: journeyDays },
  ].filter(({ value }) => value > 0);

const kept: Fact = {
  icon: icons.memories,
  text: 'Either way, everything you made is kept.',
};

/** What happens when the trial ends, and what it takes to change that. */
export const getNext = (
  { endsOn, willRenew }: Trial,
  item?: Package,
): Fact[] => {
  const date = formatDay(endsOn);

  if (!willRenew) {
    return [
      {
        icon: icons.someDay,
        text: `It ends on ${date}. You won’t be charged.`,
      },
      {
        icon: icons.today,
        text: 'Then you’re on the free plan, with a new challenge every day.',
      },
      kept,
    ];
  }

  return [
    {
      icon: icons.payment,
      text: item
        ? `Oddquest+ goes on by itself. On ${date}, you pay ${item.price} for the ${item.period}.`
        : `Oddquest+ goes on by itself. On ${date}, your paid plan starts.`,
    },
    {
      icon: icons.cancel,
      text: `To pay nothing, cancel ${getCancelTime()}. You still have the rest of it.`,
    },
    kept,
  ];
};
