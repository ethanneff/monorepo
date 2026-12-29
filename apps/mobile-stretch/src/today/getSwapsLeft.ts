import { getSwapLimit } from '@/rules/limits';
import { type Entry } from '@/types';

type Rules = {
  isPlus: boolean;
  /** Whether today's challenge no longer fits the choices, so it can go for free. */
  isUnsuited?: boolean;
};

/** The store decides. This says it before the tap. */
export const getSwapsLeft = (
  entries: Entry[],
  day: string,
  { isPlus, isUnsuited = false }: Rules,
): number => {
  const used = entries.filter(
    (entry) => entry.day === day && entry.status === 'swapped',
  ).length;
  const left = Math.max(0, getSwapLimit(isPlus) - used);

  return isUnsuited && used < getSwapLimit(true) ? Math.max(1, left) : left;
};
