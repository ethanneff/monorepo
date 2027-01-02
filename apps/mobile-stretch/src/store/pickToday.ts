import { getLocal, now } from '@shared/time';
import { pickDaily } from '@/challenges/pick';
import { isLight } from '@/challenges/pickPool';
import { type Entry } from '@/types';
import { type StretchState } from './types';

export type Start = Pick<Entry, 'challengeId' | 'day' | 'journeyId' | 'source'>;

/**
The day's challenge. Two phones of one person pick it apart from each other, so
its id is the same on both. Until one uses it, it counts as older than every
change, and the pick that was made first wins: the other can be shown for hours.
*/
export const makeToday = (
  { entries, seed }: StretchState,
  entry: Start,
): Entry => {
  const earlier = Object.values(entries).filter(
    ({ day, source }) =>
      day === entry.day && (source === 'daily' || source === 'journey'),
  ).length;

  return {
    ...entry,
    id: `${seed}-${entry.day}-${earlier + 1}`,
    status: 'active',
    updatedAt: -now(),
  };
};

export const pickToday = (
  { choices, entries, seed }: StretchState,
  today: string,
): string => {
  // The picker skips what was swapped today. Extras and the first challenge of
  // today must not come back either.
  const history = Object.values(entries).map((entry): Entry =>
    entry.day === today ? { ...entry, status: 'swapped' } : entry,
  );

  return pickDaily({
    choices,
    entries: history,
    isLight: isLight(getLocal(now()).hour),
    seed,
    today,
  }).id;
};
