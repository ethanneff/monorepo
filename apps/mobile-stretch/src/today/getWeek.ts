import { addDays, getWeekStart } from '@/rules/days';
import { isFinished } from '@/rules/entries';
import { type Entry, type Rating } from '@/types';

export type WeekDay = {
  day: string;
  /** How long it felt. The middle when nobody said. */
  length?: Rating;
  state: 'ahead' | 'before' | 'done' | 'rest' | 'today';
};

const UNANSWERED: Rating = 3;
const MOST_WEEKS = 5;

const getDays = (entries: Entry[], monday: string, today: string) => {
  const finished = entries.filter(isFinished);

  const getState = (day: string): WeekDay['state'] => {
    if (day >= today) return day === today ? 'today' : 'ahead';

    return finished.some((entry) => entry.day < day) ? 'rest' : 'before';
  };

  return Array.from({ length: 7 }, (_, index): WeekDay => {
    const day = addDays(monday, index);
    const [longest] = finished
      .filter((entry) => entry.day === day)
      .map(({ longer = UNANSWERED }) => longer)
      .sort((a, b) => b - a) as (Rating | undefined)[];

    return longest === undefined
      ? { day, state: getState(day) }
      : { day, length: longest, state: 'done' };
  });
};

/** This week, from Monday to Sunday. */
export const getWeek = (entries: Entry[], today: string): WeekDay[] =>
  getDays(entries, getWeekStart(today), today);

/** The weeks since the first day, at most the last five. */
export const getMonth = (entries: Entry[], today: string): WeekDay[][] => {
  const [first = today] = entries
    .filter(isFinished)
    .map(({ day }) => day)
    .sort((a, b) => a.localeCompare(b));
  const thisWeek = getWeekStart(today);

  return Array.from({ length: MOST_WEEKS }, (_, index) =>
    addDays(thisWeek, 7 * (index + 1 - MOST_WEEKS)),
  )
    .filter((monday) => monday >= getWeekStart(first))
    .map((monday) => getDays(entries, monday, today));
};
