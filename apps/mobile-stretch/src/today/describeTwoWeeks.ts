import { addDays } from '@/rules/days';
import { isFinished } from '@/rules/entries';
import { type Entry } from '@/types';
import { count } from './count';

const DAYS = 14;
const FELT_LONGER = 4;

/** "12 days saved in two weeks, and 9 of them felt longer." */
export const describeTwoWeeks = (entries: Entry[], today: string): string => {
  const lately = entries.filter(
    (entry) =>
      isFinished(entry) &&
      entry.day > addDays(today, -DAYS) &&
      entry.day <= today,
  );
  const saved = new Set(lately.map(({ day }) => day)).size;
  const longer = new Set(
    lately
      .filter((entry) => (entry.longer ?? 0) >= FELT_LONGER)
      .map(({ day }) => day),
  ).size;
  const start = `${count(saved, 'day')} saved in two weeks`;

  return longer === 0
    ? `${start}.`
    : `${start}, and ${longer} of them felt longer.`;
};
