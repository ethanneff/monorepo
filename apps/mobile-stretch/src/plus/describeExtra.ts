import { type Challenge } from '@/challenges/types';
import { categories } from '@/ui/categories';

/** "Creative, 10 minutes". */
export const describeExtra = ({ category, minutes }: Challenge): string =>
  `${categories[category].title}, ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
