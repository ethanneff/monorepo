import { addDays } from '@/rules/days';
import { isFinished } from '@/rules/entries';
import { getStreak } from '@/rules/streak';
import { type Entry } from '@/types';
import { count } from './count';
import { findOpenYesterday } from './findOpenYesterday';
import { getLastVisit, isAway } from './getMoment';

/** The shortest run worth a word. One day is not one yet. */
const RUN = 2;

/**
What someone should know about their days in a row before today's challenge: that
a miss today ends them, that saving yesterday's keeps them, or, on the first visit
after it is too late for that, that they ended.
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
      ? `A rest day would end your ${count(current, 'day')} in a row. Something small today keeps them going.`
      : undefined;
  }

  const lastDay = getLastVisit(done, today);
  const lastVisit = getLastVisit(entries, today);

  if (!lastDay || !lastVisit || isAway(lastDay, today)) {
    return undefined;
  }

  // That day could still be saved on the last visit, so the end was not told then.
  const wasKept =
    findOpenYesterday(entries, lastVisit) !== undefined &&
    done.every(({ day }) => day !== lastVisit);
  const { current: before } = getStreak(
    done,
    wasKept ? addDays(lastVisit, -1) : lastVisit,
  );

  if (before < RUN) {
    return undefined;
  }

  const open = findOpenYesterday(entries, today);
  const { current: saved } = getStreak(
    open ? [...done, { ...open, status: 'done' }] : done,
    today,
  );

  return saved > before
    ? `You can still save yesterday’s, and your ${count(before, 'day')} in a row will go on.`
    : `Your ${count(before, 'day')} in a row ended, and that’s all right. All ${count(total, 'day')} you saved are still here, and today can be the next one.`;
};
