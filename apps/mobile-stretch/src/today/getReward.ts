import { getChallenge } from '@/challenges/library';
import { getMeter, getNewDays } from '@/rules/meter';
import { getLevel, getPoints } from '@/rules/points';
import { getStreak } from '@/rules/streak';
import { type Category, type Entry } from '@/types';

type Reward = {
  category: Category | undefined;
  isNewLevel: boolean;
  /** The level of the challenge's category. */
  level: number;
  /** Nothing when no day of the last 7 has an answer. */
  meter: number | undefined;
  /** How many of the last 7 days had something new. */
  newDays: number;
  points: number;
  /** Where the meter was, when this day has an answer that can move it. */
  previousMeter: number | undefined;
  restsLeft: number;
  streak: number;
  toNextLevel: number;
};

const getCategory = ({ challengeId }: Entry): Category | undefined =>
  getChallenge(challengeId)?.category;

/** What finishing this one changed. */
export const getReward = (
  entries: Entry[],
  entry: Entry,
  today: string,
): Reward => {
  const others = entries.filter(({ id }) => id !== entry.id);
  const category = getCategory(entry);
  const points = getPoints(entry);
  const before = others
    .filter((other) => getCategory(other) === category)
    .reduce((sum, other) => sum + getPoints(other), 0);
  const { level, next } = getLevel(before + points);
  const { current, restsLeft } = getStreak(entries, today);

  return {
    category,
    isNewLevel: level > getLevel(before).level,
    level,
    meter: getMeter(entries, today),
    newDays: getNewDays(entries, today),
    points,
    previousMeter:
      entry.longer === undefined ? undefined : getMeter(others, today),
    restsLeft,
    streak: current,
    toNextLevel: next - before - points,
  };
};
