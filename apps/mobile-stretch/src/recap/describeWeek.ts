import { lengthWords } from '@/insights/words';
import { JOIN } from '@/memories/joinDate';
import { count as formatCount } from '@/today/count';
import { type Recap } from '@/types';
import { type WeekDay } from './getWeekDays';

const getName = (day: string): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
  });

const sortCategories = (
  counts: Recap['categories'],
): [category: string, count: number][] =>
  Object.entries(counts)
    .filter(([, count]) => count > 0)
    .sort(([, a], [, b]) => b - a);

/** "2 creative, 1 social", most first. A number stays with its word. */
export const describeCategories = (counts: Recap['categories']): string =>
  sortCategories(counts)
    .map(([category, count]) => `${count}${JOIN}${category}`)
    .join(', ');

/** "A creative, social, and mindful week", with the most first. */
export const describeKinds = (counts: Recap['categories']): string => {
  const kinds = sortCategories(counts).map(([category]) => category);
  const text =
    kinds.length > 2
      ? `${kinds.slice(0, -1).join(', ')}, and ${kinds.at(-1)}`
      : kinds.join(' and ');

  return `${kinds.at(0) === 'adventurous' ? 'An' : 'A'} ${text} week`;
};

/** The bars of a week in words, for a screen reader. */
export const describeDays = (days: WeekDay[]): string =>
  days
    .map(({ day, felt, isDone }) => {
      if (felt === undefined) {
        return `${getName(day)}, ${isDone ? 'done, with no answer' : 'nothing new'}.`;
      }

      return `${getName(day)} ${lengthWords[felt].toLowerCase()}.`;
    })
    .join(' ');

/** How to read the bars, or nothing when nobody said how any day felt. */
export const explainBars = (days: WeekDay[]): string | undefined => {
  if (days.every(({ felt }) => felt === undefined)) {
    return undefined;
  }

  const taller = 'The taller the day, the longer it felt';

  return days.some(({ felt, isDone }) => isDone && felt === undefined)
    ? `${taller}. An open circle is a day without an answer`
    : taller;
};

const getWhen = (name: string): string =>
  name === 'That week' ? 'in one week' : name.toLowerCase();

/** The picture's first line. The name is the week's, such as "Last week". */
export const getHeadline = (activeDays: number, name: string): string => {
  if (activeDays === 7) {
    const when = name === 'That week' ? 'for a week' : getWhen(name);

    return `I did something new every day ${when}`;
  }

  return `I did something new on ${formatCount(activeDays, 'day')} ${getWhen(name)}`;
};
