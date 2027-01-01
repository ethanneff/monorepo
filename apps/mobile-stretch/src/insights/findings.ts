import { count as formatCount } from '@/today/count';
import { categories as looks } from '@/ui/categories';
import { type Comparison } from './getComparisons';
import {
  type CategoryInsight,
  type Insights,
  type Period,
} from './getInsights';
import { describeAverage, formatLength } from './words';

type Finding = { detail: string; title: string };

type Names = {
  /** Both sides in one breath. */
  both: string;
  named: Finding;
  other: Finding;
};

/** `title` says which side felt longer, and `detail` names it beside a bar. */
const names: Record<Comparison['id'], Names> = {
  bolder: {
    both: 'gentle and bolder challenges',
    named: { detail: 'Bolder ones', title: 'Bolder challenges felt longer' },
    other: { detail: 'Gentle ones', title: 'Gentle challenges felt longer' },
  },
  note: {
    both: 'days with and without a note',
    named: { detail: 'With a note', title: 'Days you wrote about felt longer' },
    other: {
      detail: 'Without a note',
      title: 'Days without a note felt longer',
    },
  },
  time: {
    both: 'short and longer challenges',
    named: {
      detail: 'Over 5 minutes',
      title: 'Challenges over 5 minutes felt longer',
    },
    other: {
      detail: 'Up to 5 minutes',
      title: 'Challenges up to 5 minutes felt longer',
    },
  },
  weekend: {
    both: 'weekdays and weekends',
    named: { detail: 'Weekends', title: 'Weekends felt longer' },
    other: { detail: 'Weekdays', title: 'Weekdays felt longer' },
  },
};

const getName = (id: Comparison['id'], isNamed: boolean): Finding =>
  names[id][isNamed ? 'named' : 'other'];

/** "Weekends", beside its bar. */
export const getSideName = (id: Comparison['id'], isNamed: boolean): string =>
  getName(id, isNamed).detail;

/** "Weekends felt longer" */
export const getComparisonTitle = ({ id, sides }: Comparison): string =>
  getName(id, sides[0].isNamed).title;

const beside = (longer: number, other: number): string =>
  `${formatLength(longer)} on average, beside ${other.toFixed(1)}.`;

/** What made no clear difference, in one sentence, or nothing. */
export const describeEven = (comparisons: Comparison[]): string | undefined => {
  const even = comparisons
    .filter(({ isClear }) => !isClear)
    .map(({ id }) => names[id].both);

  return even.length === 0
    ? undefined
    : `About as long either way so far: ${even.join(', ')}.`;
};

/** How the last four weeks went beside the four before, or nothing yet. */
export const describeTrend = ({
  trend,
}: Pick<Insights, 'trend'>): string | undefined => {
  if (!trend) {
    return undefined;
  }

  const { before, isClear, now } = trend;

  if (!isClear) {
    return 'Your last four weeks felt about as long as the four before.';
  }

  return `Your last four weeks felt ${now > before ? 'longer' : 'shorter'} than the four before: ${formatLength(now)}, after ${before.toFixed(1)}.`;
};

/** The months in one line, as there is no room for all their numbers. */
export const describeMonths = (months: Period[]): string => {
  const averages = months.flatMap(({ average }) => average ?? []);
  const low = Math.min(...averages).toFixed(1);
  const high = Math.max(...averages).toFixed(1);

  return low === high
    ? `Each month came to ${high} of 5.`
    : `From ${low} to ${high} of 5 on average.`;
};

/** What can be said about the only kind with enough answers. */
const describeOne = ({
  average,
  category,
  count,
}: CategoryInsight): Finding => ({
  detail: `${formatLength(average)} on average, over ${formatCount(count, 'time')}. With three of another kind, you’ll see which feels longest.`,
  title: `Your ${category} days ${describeAverage(average).toLowerCase()}`,
});

/** The first thing to say about someone's answers, the same with and without Oddquest+. */
export const describeAll = ({
  answers,
  comparable,
  comparisons,
  isApart,
  longest,
}: Insights): Finding => {
  if (longest) {
    return {
      detail: `${formatLength(longest.average)} on average, over ${formatCount(longest.count, 'time')}.`,
      title: `${looks[longest.category].title} days feel longest to you`,
    };
  }

  const first = comparable.at(0);
  const last = comparable.at(-1);

  if (isApart && first && last) {
    return {
      detail: beside(first.average, last.average),
      title: `${looks[first.category].title} days felt longer than ${last.category} ones`,
    };
  }

  const clear = comparisons.find(({ isClear }) => isClear);

  if (clear) {
    const [longer, other] = clear.sides;

    return {
      detail: beside(longer.average, other.average),
      title: getComparisonTitle(clear),
    };
  }

  if (first && comparable.length === 1) return describeOne(first);

  if (!first) {
    return {
      detail: `${formatCount(answers, 'answer')} so far. With three of each kind, you’ll see which feels longest.`,
      title: 'Your picture is taking shape',
    };
  }

  const averages = comparable.map(({ average }) => average);
  const low = formatLength(Math.min(...averages));
  const high = formatLength(Math.max(...averages));
  // Only those in the range. The others say that they have too few.
  const compared = comparable.reduce((sum, { count }) => sum + count, 0);
  const range = low === high ? high : `${low.slice(0, 3)} to ${high}`;

  return {
    detail: `${range} on average, over ${formatCount(compared, 'answer')}. Go with what you like.`,
    title: 'No kind of day is far ahead for you',
  };
};
