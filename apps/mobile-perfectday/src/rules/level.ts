import { type Rows } from '@/types';
import { getDoneDays } from './blocks';
import { countDays } from './day';

/** How many finished blocks each level after the first takes. */
const TOP = 300;
const LEVELS = [3, 10, 25, 50, 90, 150, 220, TOP];
/** From then on each level takes as many as this. There is always a next one. */
const STEADY = 100;
/**
After more than a week without a finished block, the next one is a return. It is the
same for everyone, so changing a block's days never changes a level.
*/
const AWAY = 7;

/** Whether a day was the first good one after some days away. */
export const isReturn = (
  state: Pick<Rows, 'steps' | 'ticks'>,
  day: string,
): boolean => {
  const before = getDoneDays(state).findLast((earlier) => earlier < day);

  return before !== undefined && countDays(before, day) > AWAY;
};

/** What the level is counted from: finished blocks, and one more for each return. */
export const countPoints = (state: Pick<Rows, 'steps' | 'ticks'>): number => {
  const done = getDoneDays(state);
  const returns = done.filter(
    (day, index) => index > 0 && countDays(done[index - 1], day) > AWAY,
  ).length;

  return done.length + returns;
};

/**
The pet's level. It can't drop, because past days stay. `share` is how far it is to the next one.
*/
export const getLevel = (
  done: number,
): { level: number; next: number; share: number } => {
  const passed = LEVELS.filter((count) => count <= done).length;
  const more = done < TOP ? 0 : Math.floor((done - TOP) / STEADY);
  const from = done < TOP ? (LEVELS[passed - 1] ?? 0) : TOP + more * STEADY;
  const next = done < TOP ? LEVELS[passed] : from + STEADY;

  return {
    level: passed + more + 1,
    next: next - done,
    share: (done - from) / (next - from),
  };
};
