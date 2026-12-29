import { addDays, getWeekStart } from '@/rules/days';
import { getLength, isFinished } from '@/rules/entries';
import { getRestDays } from '@/rules/streak';
import { type Entry, type Rating } from '@/types';

export type WeekDay = {
  day: string;
  /** How long someone said it felt. */
  felt?: Rating;
  /** The same to draw, so it is the middle when nobody said. */
  length?: Rating;
  /** `rest` is a missed day that is allowed, and `missed` one that is not. */
  state: 'ahead' | 'before' | 'done' | 'missed' | 'rest' | 'today';
};

/** Thirty days can touch this many, when the first is late in its week. */
const MOST_WEEKS = 6;

const getDays = (entries: Entry[], monday: string, today: string) => {
  const finished = entries.filter(isFinished);
  const rests = getRestDays(entries, today);

  const getState = (day: string): WeekDay['state'] => {
    if (day >= today) return day === today ? 'today' : 'ahead';

    if (rests.has(day)) return 'rest';

    return finished.some((entry) => entry.day < day) ? 'missed' : 'before';
  };

  return Array.from({ length: 7 }, (_, index): WeekDay => {
    const day = addDays(monday, index);
    const longest = finished
      .filter((entry) => entry.day === day)
      .sort(
        (a, b) =>
          getLength(b) - getLength(a) || (b.longer ?? 0) - (a.longer ?? 0),
      )
      .at(0);

    return longest
      ? {
          day,
          ...(longest.longer !== undefined && { felt: longest.longer }),
          length: getLength(longest),
          state: 'done',
        }
      : { day, state: getState(day) };
  });
};

/** This week, from Monday to Sunday. */
export const getWeek = (entries: Entry[], today: string): WeekDay[] =>
  getDays(entries, getWeekStart(today), today);

/** The weeks since the first day, at most the last six. */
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
