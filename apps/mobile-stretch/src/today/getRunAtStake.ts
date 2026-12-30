import { isFinished } from '@/rules/entries';
import { getStreak } from '@/rules/streak';
import { type Entry } from '@/types';
import { count } from './count';
import { findOpenYesterday } from './findOpenYesterday';

/** The shortest run worth a word. One day is not one yet. */
export const RUN = 2;

/**
How many days in a row end unless yesterday's challenge is saved today, also once
today's is done. 0 when nothing ends.
*/
export const getRunAtStake = (entries: Entry[], today: string): number => {
  const open = findOpenYesterday(entries, today);

  if (!open) {
    return 0;
  }

  const done = entries.filter(isFinished);
  const saved = getStreak([...done, { ...open, status: 'done' }], today);
  // Yesterday itself is one of the days that saving it brings.
  const days = saved.current - getStreak(done, today).current - 1;

  return days >= RUN ? days : 0;
};

export const describeRunAtStake = (days: number): string =>
  `You can still save yesterday’s, and your ${count(days, 'day')} in a row will go on.`;
