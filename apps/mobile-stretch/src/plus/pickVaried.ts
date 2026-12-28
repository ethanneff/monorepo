import { pickExtras } from '@/challenges/pickExtras';
import { type Challenge } from '@/challenges/types';
import { type Category } from '@/types';
import { categories } from '@/ui/categories';

const COUNT = 3;

/** Extras of three kinds, someone's interests first, unless they chose a kind. */
export const pickVaried = (
  input: Parameters<typeof pickExtras>[0],
): Challenge[] => {
  if (input.category) {
    return pickExtras(input);
  }

  const kinds = new Set([
    ...input.choices.interests,
    ...(Object.keys(categories) as Category[]),
  ]);

  return [...kinds]
    .flatMap((category) => pickExtras({ ...input, category }).slice(0, 1))
    .slice(0, COUNT);
};
