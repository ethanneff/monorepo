import { getSwapLimit } from '@/rules/limits';
import { type Entry } from '@/types';

/** The store decides. This says it before the tap. */
export const getSwapsLeft = (
  entries: Entry[],
  day: string,
  isPlus: boolean,
): number => {
  const used = entries.filter(
    (entry) => entry.day === day && entry.status === 'swapped',
  ).length;

  return Math.max(0, getSwapLimit(isPlus) - used);
};
