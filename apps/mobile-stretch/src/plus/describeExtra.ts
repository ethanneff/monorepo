import { type Ability, type Challenge } from '@/challenges/types';
import { getVersion, needsEasier, type Version } from '@/challenges/version';
import { categories } from '@/ui/categories';
import { describeMinutes } from '@/words';

/** The version of a challenge nobody started yet, for what someone finds hard. */
const getExtra = (challenge: Challenge, hard?: Ability[]): Version =>
  getVersion(challenge, needsEasier(challenge, hard));

export const getExtraText = (challenge: Challenge, hard?: Ability[]): string =>
  getExtra(challenge, hard).text;

/** "Creative, 10 minutes, plus the trip". An easier version needs no trip. */
export const describeExtra = (challenge: Challenge, hard?: Ability[]): string =>
  `${categories[challenge.category].title}, ${describeMinutes(getExtra(challenge, hard))}`;
