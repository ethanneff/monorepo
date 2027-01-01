import { count as formatCount } from '@/today/count';
import { type Rating } from '@/types';

/** What the numbers on this page mean. */
export const SCALE = '1 is a day that flew by, 5 is one that felt much longer.';

/** "4.2 of 5" */
export const formatLength = (average: number): string =>
  `${average.toFixed(1)} of 5`;

/** The same for columns. */
export const TALLER = 'The taller it is, the longer its days felt.';

const LONGEST = 5;

/** How far a bar goes. The shortest answer is 1, so that is where it begins. */
export const getShare = (length: number): number =>
  (length - 1) / (LONGEST - 1);

/** "December", or "December 2025" in another year. */
export const formatMonth = (start: string, today: string): string =>
  new Date(`${start}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    timeZone: 'UTC',
    year: start.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
  });

/** What stands under a column: a few letters, and more where something begins. */
export type ShortName = { begins?: string; short: string };

/** "21" for a week by its Monday, with "Dec" where a month begins. */
export const shortenWeek = (start: string, before = ''): ShortName => ({
  short: String(Number(start.slice(8))),
  ...(start.slice(0, 7) !== before.slice(0, 7) && {
    begins: formatMonth(start, start).slice(0, 3),
  }),
});

/** "D" for December, with "’26" where a year begins. */
export const shortenMonth = (start: string, before = ''): ShortName => ({
  short: formatMonth(start, start).slice(0, 1),
  ...(start.slice(0, 4) !== before.slice(0, 4) && {
    begins: `’${start.slice(2, 4)}`,
  }),
});

/** "Last week, 3.8 of 5, 6 times", for a screen reader. */
export const describePeriod = (
  name: string,
  { average, count }: { average?: number; count: number },
): string =>
  average === undefined
    ? `${name}, No answers`
    : `${name}, ${formatLength(average)}, ${formatCount(count, 'time')}`;

/** The steps of "Did today feel longer?" in words. */
export const lengthWords: Record<Rating, string> = {
  1: 'Flew by',
  2: 'Felt a bit shorter',
  3: 'Felt as long as usual',
  4: 'Felt a bit longer',
  5: 'Felt much longer',
};

/** "Felt a bit longer" for an average, rounded as the meter does. */
export const describeAverage = (average: number): string =>
  lengthWords[Math.round(average) as Rating];
