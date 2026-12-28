import { type Rating } from '@/types';

/** The steps of "How fast did last week go by?" in words. */
export const paceWords: Record<Rating, string> = {
  1: 'It flew by',
  2: 'Quite fast',
  3: 'In between',
  4: 'Quite long',
  5: 'It felt long',
};
