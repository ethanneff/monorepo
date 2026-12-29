import { getLongestCategory } from '@/challenges/pickLongest';
import { addDays } from '@/rules/days';
import { isFinished } from '@/rules/entries';
import { type Category, type Entry } from '@/types';
import { describeTwoWeeks } from './describeTwoWeeks';

/** What today gives that the day before did not, from what the person wrote. */
export type Moment =
  | {
      category: Category | undefined;
      entry: Entry;
      kind: 'fortnight';
      line: string;
    }
  | { entry: Entry; kind: 'return'; total: number }
  | { entry: Entry; kind: 'second' }
  | { entry: Entry | undefined; kind: 'week' }
  | { entry?: Entry; kind: 'first' }
  | { kind: 'month' };

const AWAY_DAYS = 7;
const DAY = 86_400_000;

const kinds = [
  [30, 'month'],
  [14, 'fortnight'],
  [7, 'week'],
  [2, 'second'],
] as const;

// Days have no time of day here, so the clock changes don't matter.
const countDays = (from: string, to: string): number =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/** Whether so much time passed since the last finished day that it is a return. */
export const isAway = (last: string, day: string): boolean =>
  countDays(last, day) >= AWAY_DAYS;

/** The last day before today with the app open. An entry is made on every visit. */
export const getLastVisit = (
  entries: Entry[],
  today: string,
): string | undefined =>
  entries
    .map(({ day }) => day)
    .filter((day) => day < today)
    .sort((a, b) => a.localeCompare(b))
    .at(-1);

const hasNote = ({ note = '' }: Entry): boolean => note.trim() !== '';

/** The day that felt longest, one with a note if several did. */
const getLongest = (entries: Entry[]): Entry | undefined =>
  [...entries]
    .sort(
      (a, b) =>
        (b.longer ?? 0) - (a.longer ?? 0) ||
        Number(hasNote(b)) - Number(hasNote(a)) ||
        b.day.localeCompare(a.day),
    )
    .at(0);

/**
Each comes on the first visit on or after its day, so a rest day never costs
someone one, and it stays until that day ends.
*/
export const getMoment = (
  entries: Entry[],
  today: string,
): Moment | undefined => {
  const past = entries
    .filter((entry) => isFinished(entry) && entry.day < today)
    .sort((a, b) => a.day.localeCompare(b.day));
  const first = past.at(0);
  const last = past.at(-1);

  if (!first || !last) {
    const entry = entries.find(
      (other) => isFinished(other) && other.day === today,
    );

    return { ...(entry && { entry }), kind: 'first' };
  }

  const lastVisit = getLastVisit(entries, today) ?? last.day;

  if (isAway(last.day, today) && !isAway(last.day, lastVisit)) {
    return {
      entry: last,
      kind: 'return',
      total: new Set(past.map((entry) => entry.day)).size,
    };
  }

  const day = countDays(first.day, today) + 1;
  const lastDay = countDays(first.day, lastVisit) + 1;
  const [, kind] =
    kinds.find(([start]) => start <= day && start > lastDay) ?? [];

  switch (kind) {
    case 'fortnight': {
      // The day of the first week was shown a week ago.
      const lately = past.filter((entry) => entry.day > addDays(today, -7));

      return {
        category: getLongestCategory(past),
        entry: getLongest(lately) ?? last,
        kind,
        line: describeTwoWeeks(past, today),
      };
    }
    case 'month': {
      return { kind };
    }
    case 'second': {
      return { entry: first, kind };
    }
    case 'week': {
      const rated = past.filter(({ longer }) => longer !== undefined);

      return { entry: getLongest(rated), kind };
    }
    default: {
      return undefined;
    }
  }
};
