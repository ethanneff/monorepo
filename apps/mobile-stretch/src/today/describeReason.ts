import { type PickReason } from '@/challenges/pickReason';
import { categories } from '@/ui/categories';

/** Why today's challenge is this one, in the person's own answers and swaps. */
export const describeReason = ({ category, kind }: PickReason): string => {
  const { title } = categories[category];

  return kind === 'rated'
    ? `${title} days have felt longer to you, so here is another.`
    : `You swapped something ${title.toLowerCase()} lately, so here is another kind.`;
};
