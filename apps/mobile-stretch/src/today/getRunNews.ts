import { isFinished } from '@/rules/entries';
import { getStreak } from '@/rules/streak';
import { type Entry } from '@/types';
import { count } from './count';
import { getLastVisit, isAway } from './getMoment';

/** The shortest run worth a word. One day is not one yet. */
const RUN = 2;

/**
What someone should know about their days in a row before today's challenge: that
a miss today ends them, or, on the first visit after it, that they ended.
*/
export const getRunNews = (
  entries: Entry[],
  today: string,
): string | undefined => {
  const done = entries.filter((entry) => isFinished(entry));
  const { current, restsLeft, total } = getStreak(done, today);

  if (done.some(({ day }) => day === today)) {
    return undefined;
  }

  if (current > 0) {
    return restsLeft === 0 && current >= RUN
      ? `A rest day would end your ${count(current, 'day')}. Something small today keeps them.`
      : undefined;
  }

  const lastDay = getLastVisit(done, today);
  const lastVisit = getLastVisit(entries, today);

  if (!lastDay || !lastVisit || isAway(lastDay, today)) {
    return undefined;
  }

  const { current: before } = getStreak(done, lastVisit);

  return before >= RUN
    ? `Your run of ${count(before, 'day')} ended, and that’s all right. All ${count(total, 'day')} you saved are still here, and a new run starts today.`
    : undefined;
};
