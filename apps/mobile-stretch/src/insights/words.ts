import { type Rating } from '@/types';

/** What the numbers on this page mean. */
export const SCALE = '1 is a day that flew by, 5 is one that felt much longer.';

/** "4.2 of 5" */
export const formatLength = (average: number): string =>
  `${average.toFixed(1)} of 5`;

export const formatCount = (count: number, unit: string): string =>
  `${count} ${unit}${count === 1 ? '' : 's'}`;

/** "December", or "December 2025" in another year. */
export const formatMonth = (start: string, today: string): string =>
  new Date(`${start}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    timeZone: 'UTC',
    year: start.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
  });

/** The steps of "Did today feel longer?" in words. */
export const lengthWords: Record<Rating, string> = {
  1: 'Flew by',
  2: 'Felt a bit shorter',
  3: 'Felt as long as usual',
  4: 'Felt a bit longer',
  5: 'Felt much longer',
};
