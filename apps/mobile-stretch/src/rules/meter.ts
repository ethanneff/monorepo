import { addDays } from '@shared/time';
import type { Entry } from '../types';
import { isFinished } from './entries';

const DAYS = 7;
const MOST = 5;

const getRecent = (entries: Entry[], today: string): Entry[] => {
  const first = addDays(today, 1 - DAYS);

  return entries.filter(
    (entry) => isFinished(entry) && entry.day >= first && entry.day <= today,
  );
};

/** How many of the last 7 days had something new. */
export const getNewDays = (entries: Entry[], today: string): number =>
  new Set(getRecent(entries, today).map(({ day }) => day)).size;

/**
How long the days with something new felt, from 0 to 100, over the last 7. Only
days with an answer count, so a rest day or a skipped answer never lowers it.
Nothing without an answer.
*/
export const getMeter = (
  entries: Entry[],
  today: string,
): number | undefined => {
  const best = new Map<string, number>();

  for (const { day, longer } of getRecent(entries, today)) {
    if (longer !== undefined) {
      best.set(day, Math.max(best.get(day) ?? 0, longer));
    }
  }

  const sum = best.values().reduce((all, one) => all + one, 0);

  return best.size === 0
    ? undefined
    : Math.round((sum / best.size / MOST) * 100);
};
