import { getChallenge } from '@/challenges/library';
import { getLongestCategory } from '@/challenges/pickLongest';
import { addDays, getWeekStart } from '@/rules/days';
import { type Category, type Entry } from '@/types';
import { type Comparison, getComparisons } from './getComparisons';
import { getAverage, isClear } from './isClear';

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
  /** Those with enough answers to compare, longest first. */
  comparable: CategoryInsight[];
  /** What else the days have in common, the surest difference first. */
  comparisons: Comparison[];
  /**
  Whether the kind that felt longest is clearly ahead of the one that felt
  shortest. It is stricter, as they are picked from up to five.
  */
  isApart: boolean;
  /** Missing when no kind is clearly ahead. */
  longest: CategoryInsight | undefined;
  /** Newest first. */
  months: Period[];
  /** The last four weeks beside the four before, or missing with too few answers. */
  trend: Trend | undefined;
  /** Newest first. */
  weeks: Period[];
};

export type Period = {
  /** From 1 to 5, or missing when nothing was answered. */
  average: number | undefined;
  count: number;
  start: string;
};

type Trend = { before: number; isClear: boolean; now: number };

/** Fewer answers about a kind are too few to compare it. */
export const ENOUGH = 3;
const ENOUGH_FOR_TREND = 6;
const TREND_DAYS = 28;
/** For the two furthest apart of several, which chance alone sets apart sooner. */
const VERY_SURE = 3;
const MOST_WEEKS = 8;
const MOST_MONTHS = 12;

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

const getTrend = (answered: Entry[], today: string): Trend | undefined => {
  const middle = addDays(today, 1 - TREND_DAYS);
  const first = addDays(middle, -TREND_DAYS);
  const collect = (from: string, to: string): number[] =>
    answered.flatMap(({ day, longer }) =>
      day >= from && day < to ? (longer ?? []) : [],
    );
  const now = collect(middle, addDays(today, 1));
  const before = collect(first, middle);

  return Math.min(now.length, before.length) < ENOUGH_FOR_TREND
    ? undefined
    : {
        before: getAverage(before),
        isClear: isClear(now, before),
        now: getAverage(now),
      };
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

  const comparable = getComparable(categories);
  const [top = [], bottom = []] = [comparable.at(0), comparable.at(-1)].map(
    (insight) => insight && values.get(insight.category),
  );

  return {
    answers: answered.length,
    categories,
    comparable,
    comparisons: getComparisons(answered),
    isApart: comparable.length > 1 && isClear(top, bottom, VERY_SURE),
    longest: categories.find(({ category }) => category === longest),
    months: getPeriods({
      answered,
      getStart: getMonthStart,
      most: MOST_MONTHS,
      today,
    }),
    trend: getTrend(answered, today),
    weeks: getPeriods({
      answered,
      getStart: getWeekStart,
      most: MOST_WEEKS,
      today,
    }),
  };
};
