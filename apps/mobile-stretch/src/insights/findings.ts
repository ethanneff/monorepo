import { count as formatCount } from '@/today/count';
import { categories as looks } from '@/ui/categories';
import { type CategoryInsight, type Insights } from './getInsights';
import { formatLength } from './words';

type Finding = { detail: string; title: string };

const getFeeling = (average: number): string => {
  if (average >= 4) return 'much longer';
  if (average > 3) return 'a little longer';

  return average > 2 ? 'about as long as any other' : 'shorter';
};

/** What someone's answers say when every kind is compared. */
export const describeAll = ({
  answers,
  categories,
  isComparable,
  longest,
}: Insights): Finding => {
  if (longest) {
    return {
      detail: `${formatLength(longest.average)} on average, over ${formatCount(longest.count, 'time')}.`,
      title: `${looks[longest.category].title} days feel longest to you`,
    };
  }

  if (!isComparable) {
    return {
      detail: `${formatCount(answers, 'answer')} so far. With three of each kind, you’ll see which feels longest.`,
      title: 'Your picture is taking shape',
    };
  }

  const averages = categories.map(({ average }) => average);
  const low = formatLength(Math.min(...averages));
  const high = formatLength(Math.max(...averages));
  const range = low === high ? high : `${low.slice(0, 3)} to ${high}`;

  return {
    detail: `${range} on average, over ${formatCount(answers, 'answer')}. Go with what you like.`,
    title: 'No kind of day is far ahead for you',
  };
};

/** What can be said about the kind someone does most, without the others. */
export const describeOne = ({
  average,
  category,
  count,
}: CategoryInsight): Finding => ({
  detail: `${formatLength(average)} on average, over ${formatCount(count, 'time')}. It’s the kind you do most.`,
  title: `Your ${category} days feel ${getFeeling(average)}`,
});
