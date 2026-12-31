import { getRestStart } from '@/challenges/pickPool';
import { addDays } from '@/rules/days';
import { type Entry } from '@/types';

/** What fits a journey may come again after this many days, before it leaves its subject. */
const SHORT_REST = 30;

/** How rested a challenge is: fully, enough for its own journey, or not yet. */
export type Rest = 0 | 1 | 2;

/**
How rested everything finished lately is. It counts back from the last day
something was done, so tomorrow's day stays what the app said it would be.
*/
export const getRests = (entries: Entry[]): Map<string, Rest> => {
  const done = entries
    .filter(({ status }) => status === 'done')
    .sort((a, b) => a.day.localeCompare(b.day));
  const last = done.at(-1)?.day;

  if (last === undefined) {
    return new Map();
  }

  const start = getRestStart(last);
  const short = addDays(last, -SHORT_REST);

  return new Map(
    done
      .filter(({ day }) => day >= start)
      .map(({ challengeId, day }) => [challengeId, day >= short ? 2 : 1]),
  );
};
