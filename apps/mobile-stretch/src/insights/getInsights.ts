import { getChallenge } from '@/challenges/library';
import { getLongestCategory } from '@/challenges/pickLongest';
import { addDays, getWeekStart } from '@/rules/days';
import { type Category, type Entry } from '@/types';

export type CategoryInsight = {
  average: number;
  category: Category;
  count: number;
};

export type Insights = {
  /** How many times someone said how long a day felt. */
  answers: number;
  /** Longest first. */
  categories: CategoryInsight[];
  /** Whether at least two kinds have enough answers to compare. */
  isComparable: boolean;
  /** Missing when no kind is clearly ahead. */
  longest: CategoryInsight | undefined;
  /** Newest first. */
  months: Period[];
  /** Newest first. */
  weeks: Period[];
};

export type Period = {
  /** From 1 to 5, or missing when nothing was answered. */
  average: number | undefined;
  count: number;
  start: string;
};

const ENOUGH = 3;
const MOST_WEEKS = 8;
const MOST_MONTHS = 12;

const getAverage = (values: number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

const getMonthStart = (day: string): string => `${day.slice(0, 7)}-01`;

const getPeriods = ({
  answered,
  getStart,
  most,
  today,
}: {
  answered: Entry[];
  getStart: (day: string) => string;
  most: number;
  today: string;
}): Period[] => {
  const lengths = new Map<string, number[]>();
  const periods: Period[] = [];
  let start = getStart(today);
  let first = start;

  for (const { day, longer } of answered) {
    if (longer === undefined) {
      continue;
    }

    const own = getStart(day);

    lengths.set(own, [...(lengths.get(own) ?? []), longer]);
    first = own < first ? own : first;
  }

  while (lengths.size > 0 && start >= first && periods.length < most) {
    const values = lengths.get(start) ?? [];

    periods.push({
      average: values.length === 0 ? undefined : getAverage(values),
      count: values.length,
      start,
    });
    start = getStart(addDays(start, -1));
  }

  return periods;
};

const getComparable = (categories: CategoryInsight[]): CategoryInsight[] =>
  categories.filter(({ count }) => count >= ENOUGH);

/** What someone's own answers say about which days feel long. */
export const getInsights = ({
  entries,
  today,
}: {
  entries: Entry[];
  today: string;
}): Insights => {
  const answered = entries.filter(
    ({ day, longer }) => longer !== undefined && day <= today,
  );
  const values = new Map<Category, number[]>();

  for (const { challengeId, longer } of answered) {
    const category = getChallenge(challengeId)?.category;

    if (category && longer !== undefined) {
      values.set(category, [...(values.get(category) ?? []), longer]);
    }
  }

  const categories = [...values]
    .map(([category, ratings]) => ({
      average: getAverage(ratings),
      category,
      count: ratings.length,
    }))
    .sort((a, b) => b.average - a.average || b.count - a.count);

  // Today names it by the same rule, so the two never disagree.
  const longest = getLongestCategory(answered);

  return {
    answers: answered.length,
    categories,
    isComparable: getComparable(categories).length > 1,
    longest: categories.find(({ category }) => category === longest),
    months: getPeriods({
      answered,
      getStart: getMonthStart,
      most: MOST_MONTHS,
      today,
    }),
    weeks: getPeriods({
      answered,
      getStart: getWeekStart,
      most: MOST_WEEKS,
      today,
    }),
  };
};
