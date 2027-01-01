import { type Category, type Entry } from '@/types';
import { getChallenge } from './library';

const ENOUGH = 3;
const CLEAR_LEAD = 0.3;
/** The points a category is ahead by over all its answers. Fewer need a bigger lead. */
const CLEAR_POINTS = 3;

/**
The category whose days felt longest, or nothing while that could be chance. It
needs two categories with enough answers, and a clear lead over every other.
*/
export const getLongestCategory = (entries: Entry[]): Category | undefined => {
  const answers = new Map<Category, number[]>();

  for (const { challengeId, longer } of entries) {
    const category = getChallenge(challengeId)?.category;

    if (category && longer !== undefined) {
      answers.set(category, [...(answers.get(category) ?? []), longer]);
    }
  }

  const [best, ...others] = [...answers]
    .filter(([, { length }]) => length >= ENOUGH)
    .map(([category, ratings]) => ({
      average:
        ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length,
      category,
      count: ratings.length,
    }))
    .sort((a, b) => b.average - a.average);

  const isClear = others.every(({ average, count }) => {
    const lead = best.average - average;

    return (
      lead >= CLEAR_LEAD && lead * Math.min(best.count, count) >= CLEAR_POINTS
    );
  });

  return isClear && others.length > 0 ? best.category : undefined;
};
