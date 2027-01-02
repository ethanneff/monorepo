import { addDays, getWeekStart } from '@shared/time';
import { type Rows } from '@/types';
import { getBlocks, getDoneDays } from './blocks';
import { countDays, listDays } from './day';
import { getDayKind, getFirstDay } from './misses';
import { getWeekdays } from './pace';

/** A week is good with this many good days, so two are to spare. */
export const GOOD = 5;
const LAST = 6;
/** In the week someone began, fewer days are there to be good. */
const LEAST = 3;

export type DayKind = 'later' | ReturnType<typeof getDayKind>;

type Source = Pick<Rows, 'blocks' | 'steps' | 'ticks'>;

/** How many days a week there is something to do. Fewer than five need no more. */
const countWanted = (state: Source): number => {
  const days = getBlocks(state).map(
    (block) => getWeekdays(block) ?? [0, 1, 2, 3, 4, 5, 6],
  );

  return Math.max(1, new Set(days.flat()).size);
};

const isGood = (state: Source, monday: string): boolean => {
  const first = getFirstDay(state) ?? monday;
  const sunday = addDays(monday, LAST);
  const from = first > monday ? first : monday;
  const done = new Set(
    getDoneDays(state).filter((day) => from <= day && day <= sunday),
  ).size;
  const days = countDays(from, sunday) + 1;

  return (
    done >=
    Math.min(
      countWanted(state),
      Math.max(LEAST, Math.min(GOOD, days - (7 - GOOD))),
    )
  );
};

/** Good weeks in a row, up to now. A week that isn't over can only add to them. */
export const countGoodWeeks = (state: Source, today: string): number => {
  const first = getFirstDay(state);

  if (first === undefined) {
    return 0;
  }

  const monday = getWeekStart(today);
  let week = addDays(monday, -7);
  let count = isGood(state, monday) ? 1 : 0;

  while (week >= getWeekStart(first) && isGood(state, week)) {
    count += 1;
    week = addDays(week, -7);
  }

  return count;
};

/** The seven days of the week that a day is in, and how each went. */
export const getWeek = (
  state: Source,
  from: string,
  today: string,
): { day: string; kind: DayKind }[] => {
  const monday = getWeekStart(from);

  return listDays(monday, addDays(monday, LAST)).map((day) => ({
    day,
    kind: day > today ? 'later' : getDayKind(state, day, today),
  }));
};
