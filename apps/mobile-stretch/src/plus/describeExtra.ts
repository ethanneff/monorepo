import { type Challenge } from '@/challenges/types';
import { categories } from '@/ui/categories';
import { describeMinutes } from '@/words';

/** The words of a challenge nobody started yet, in the version someone wants first. */
export const getExtraText = (
  { easier, text }: Challenge,
  prefersEasier: boolean,
): string => (prefersEasier ? (easier ?? text) : text);

/** "Creative, 10 minutes, plus the trip". An easier version needs no trip. */
export const describeExtra = (
  { category, easier, minutes, trip }: Challenge,
  prefersEasier: boolean,
): string => {
  const isEasier = prefersEasier && easier !== undefined;

  return `${categories[category].title}, ${describeMinutes({ minutes, trip: isEasier ? undefined : trip })}`;
};
