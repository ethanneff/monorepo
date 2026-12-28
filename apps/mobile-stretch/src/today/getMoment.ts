import { getChallenge } from '@/challenges/library';
import { isFinished } from '@/rules/entries';
import { type Category, type Entry } from '@/types';

/** What today gives that the day before did not, from what the person wrote. */
export type Moment =
  | { category: Category | undefined; kind: 'fortnight' }
  | { entry: Entry; kind: 'return'; total: number }
  | { entry: Entry; kind: 'second' }
  | { entry: Entry | undefined; kind: 'week' }
  | { kind: 'first' }
  | { kind: 'month' };

const AWAY_DAYS = 7;
const DAY = 86_400_000;
const FEW_ANSWERS = 2;

const kinds = [
  [30, 'month'],
  [14, 'fortnight'],
  [7, 'week'],
  [2, 'second'],
] as const;

// Days have no time of day here, so the clock changes don't matter.
const countDays = (from: string, to: string): number =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY);

const hasNote = ({ note = '' }: Entry): boolean => note.trim() !== '';

/** The day that felt longest, one with a note if several did. */
const getLongest = (entries: Entry[]): Entry | undefined =>
  entries
    .filter(({ longer }) => longer !== undefined)
    .sort(
      (a, b) =>
        (b.longer ?? 0) - (a.longer ?? 0) ||
        Number(hasNote(b)) - Number(hasNote(a)) ||
        b.day.localeCompare(a.day),
    )
    .at(0);

const getLongestCategory = (entries: Entry[]): Category | undefined => {
  const answers = new Map<Category, number[]>();

  for (const { challengeId, longer } of entries) {
    const category = getChallenge(challengeId)?.category;

    if (category && longer !== undefined) {
      answers.set(category, [...(answers.get(category) ?? []), longer]);
    }
  }

  return [...answers]
    .filter(([, { length }]) => length >= FEW_ANSWERS)
    .map(([category, ratings]) => ({
      category,
      count: ratings.length,
      mean: ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length,
    }))
    .sort((a, b) => b.mean - a.mean || b.count - a.count)
    .at(0)?.category;
};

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
    return { kind: 'first' };
  }

  // An entry is made on every visit, so it also says when someone was here.
  const [lastVisit = last.day] = entries
    .map((entry) => entry.day)
    .filter((day) => day < today)
    .sort((a, b) => b.localeCompare(a));
  const isAway = (day: string): boolean =>
    countDays(last.day, day) >= AWAY_DAYS;

  if (isAway(today) && !isAway(lastVisit)) {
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
      return { category: getLongestCategory(past), kind };
    }
    case 'month': {
      return { kind };
    }
    case 'second': {
      return { entry: first, kind };
    }
    case 'week': {
      return { entry: getLongest(past), kind };
    }
    default: {
      return undefined;
    }
  }
};
