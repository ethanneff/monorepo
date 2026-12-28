import { type Entry } from '@/types';

// The store decides. These say it before the tap, and a test keeps them equal.
const SWAPS_FREE = 1;
const SWAPS_PLUS = 3;

export const getSwapsLeft = (
  entries: Entry[],
  day: string,
  isPlus: boolean,
): number => {
  const used = entries.filter(
    (entry) => entry.day === day && entry.status === 'swapped',
  ).length;

  return Math.max(0, (isPlus ? SWAPS_PLUS : SWAPS_FREE) - used);
};
