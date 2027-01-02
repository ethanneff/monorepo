import { addDays } from '@shared/time';
import { isFinished } from '@/rules/entries';
import { getStreak } from '@/rules/streak';
import { type Entry } from '@/types';
import { count } from './count';
import { findOpenYesterday } from './findOpenYesterday';
import { getLastVisit, isAway } from './getMoment';
import { describeRunAtStake, getRunAtStake, RUN } from './getRunAtStake';

/**
What someone should know about their days in a row before today's challenge: that
a miss today ends them, that saving yesterday's keeps them, or, on the first visit
after it is too late for that, that they ended. Large text gets the short words, so the challenge stays in view.
*/
export const getRunNews = (
  entries: Entry[],
  today: string,
  isShort = false,
): string | undefined => {
  const atStake = getRunAtStake(entries, today);

  if (atStake > 0) {
    return describeRunAtStake(atStake);
  }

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

  if (before < RUN) return undefined;

  const ended = `Your ${count(before, 'day')} in a row ended, and that’s all right.`;

  return isShort
    ? ended
    : `${ended} All ${count(total, 'day')} you saved are still here, and today can be the next one.`;
};
