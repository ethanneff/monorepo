import { type Category, type Comfort, type Entry } from '@/types';
import { addDays } from '../rules/days';
import { isFinished } from '../rules/entries';
import { getChallenge } from './library';
import { getLongestCategory } from './pickLongest';
import { getRestStart } from './pickPool';
import { type Choices } from './types';

const INTEREST = 5;
/** The chance of a level, by its distance from the chosen one. */
const CLOSENESS = [1, 0.5, 0.15];
const SWAP_DAYS = 14;
/** What each swap leaves of the chance of its category and of its level. */
const SWAPPED_CATEGORY = 0.6;
const SWAPPED_LEVEL = 0.9;
/** A few answers can be chance, so they count as if some were average. */
const RATING_CAUTION = 3;
const MOST_LIKED = 2;

type Weights = {
  getCategoryWeight: (category: Category) => number;
  getLevelWeight: (comfort: Comfort) => number;
  /** Whether its days clearly felt longest, by the test that day 14 uses. */
  isLiked: (category: Category) => boolean;
  /** Whether one was swapped away in the last two weeks. */
  isSwapped: (category: Category) => boolean;
};

const add = <Key>(sums: Map<Key, number>, key: Key, value: number): void => {
  sums.set(key, (sums.get(key) ?? 0) + value);
};

/** How much longer than usual each category felt, against the person's own average. */
const getLikes = (history: Entry[], today: string): Map<Category, number> => {
  const start = getRestStart(today);
  const answers = history.flatMap(({ challengeId, day, longer }) => {
    const category = getChallenge(challengeId)?.category;

    return category && longer !== undefined && day >= start
      ? { category, longer }
      : [];
  });
  const average =
    answers.reduce((sum, { longer }) => sum + longer, 0) / answers.length;
  const counts = new Map<Category, number>();
  const leads = new Map<Category, number>();

  for (const { category, longer } of answers) {
    add(counts, category, 1);
    add(leads, category, longer - average);
  }

  return new Map(
    [...leads].map(([category, lead]) => {
      const like = lead / ((counts.get(category) ?? 0) + RATING_CAUTION);

      return [category, Math.min(MOST_LIKED, Math.max(0, like))];
    }),
  );
};

/** What someone's choices, swaps, and ratings say about what to pick. */
export const getWeights = (
  { comfort: chosen, interests }: Choices,
  history: Entry[],
  today: string,
): Weights => {
  const swapStart = addDays(today, -SWAP_DAYS);
  const categories = new Map<Category, number>();
  const levels = new Map<Comfort, number>();
  const likes = getLikes(history, today);

  for (const { challengeId, day, status } of history) {
    const challenge = getChallenge(challengeId);

    if (!challenge || status !== 'swapped' || day < swapStart) {
      continue;
    }

    add(categories, challenge.category, 1);
    add(levels, challenge.comfort, 1);
  }

  return {
    getCategoryWeight: (category) =>
      (interests.includes(category) ? INTEREST : 1) *
      (1 + (likes.get(category) ?? 0)) *
      SWAPPED_CATEGORY ** (categories.get(category) ?? 0),
    getLevelWeight: (comfort) =>
      CLOSENESS[chosen - comfort] * SWAPPED_LEVEL ** (levels.get(comfort) ?? 0),
    isLiked: (category) =>
      (likes.get(category) ?? 0) > 0 &&
      getLongestCategory(history.filter(isFinished)) === category,
    isSwapped: (category) => categories.has(category),
  };
};
