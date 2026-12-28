import { type Challenge } from '@/challenges/types';
import { getVersion } from '@/challenges/version';
import { categories } from '@/ui/categories';
import { describeMinutes } from '@/words';

/** The words of a challenge nobody started yet, in the version someone wants first. */
export const getExtraText = (
  challenge: Challenge,
  prefersEasier: boolean,
): string => getVersion(challenge, prefersEasier).text;

/** "Creative, 10 minutes, plus the trip". An easier version needs no trip. */
export const describeExtra = (
  challenge: Challenge,
  prefersEasier: boolean,
): string =>
  `${categories[challenge.category].title}, ${describeMinutes(getVersion(challenge, prefersEasier))}`;
