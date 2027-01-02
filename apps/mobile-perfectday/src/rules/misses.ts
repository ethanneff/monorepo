import { addDays, getWeekStart } from '@shared/time';
import { type Rows } from '@/types';
import { compareDays, getBlocks, getDoneDays } from './blocks';
import { countDays, getAppDay, listDays } from './day';
import { getWeekdays } from './pace';

const SKIPS = 2;
/** After this many days away, one step is offered whatever was skipped. */
const AWAY = 3;

type Source = Pick<Rows, 'blocks' | 'steps' | 'ticks'>;

/** Whether there is anything for every day. Without it, no day can be missed. */
const hasDaily = (state: Pick<Rows, 'blocks'>): boolean =>
  getBlocks(state).some((block) => getWeekdays(block) === undefined);

/** The first day of all, or nothing before the first visit. */
export const getFirstDay = ({
  blocks,
}: Pick<Rows, 'blocks'>): string | undefined =>
  Object.values(blocks)
    .map(({ startedOn }) => startedOn)
    .sort(compareDays)
    .at(0);

/**
How a day went. The first two empty days of a week are free, and used without
asking. `open` is a day that isn't over, or that nothing was planned for.
*/
export const getDayKind = (
  state: Source,
  day: string,
  today: string,
): 'done' | 'missed' | 'open' | 'skipped' => {
  const done = new Set(getDoneDays(state));

  if (done.has(day)) {
    return 'done';
  }

  const first = getFirstDay(state);

  if (first === undefined || day < first || day >= today || !hasDaily(state)) {
    return 'open';
  }

  const monday = getWeekStart(day);
  const empty = listDays(first > monday ? first : monday, day).filter(
    (earlier) => !done.has(earlier),
  );

  return empty.length <= SKIPS ? 'skipped' : 'missed';
};

/** How many free days are left in the week of today. */
export const countSkipsLeft = (state: Source, today: string): number => {
  const monday = getWeekStart(today);
  const used = listDays(monday, addDays(today, -1)).filter((day) =>
    ['missed', 'skipped'].includes(getDayKind(state, day, today)),
  ).length;

  return Math.max(0, SKIPS - used);
};

/** Whether to offer one step only: after a missed day, or some days away. */
export const isComingBack = (state: Source, now: number): boolean => {
  const today = getAppDay(now);
  const first = getFirstDay(state);

  if (first === undefined || first >= today || !hasDaily(state)) {
    return false;
  }

  const begun = new Set(
    Object.values(state.ticks)
      .filter(({ isDone }) => isDone)
      .map(({ day }) => day),
  );
  const yesterday = addDays(today, -1);

  // One step is enough to be back, as the page for it says.
  if (begun.has(today) || begun.has(yesterday)) {
    return false;
  }

  const last = [...begun].sort(compareDays).at(-1) ?? first;

  return (
    getDayKind(state, yesterday, today) === 'missed' ||
    countDays(last, today) > AWAY
  );
};
