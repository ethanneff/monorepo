import { addDays } from '@shared/time';

/** How many extra challenges someone with Oddquest+ can start in a day. */
export const EXTRAS_A_DAY = 3;

/** How many times a day's challenge can be swapped. */
export const getSwapLimit = (isPlus: boolean): number => (isPlus ? 3 : 1);

/** How many days of memories the free plan shows. Older ones are kept, out of sight. */
const FREE_MEMORY_DAYS = 30;

export const getFirstFreeDay = (today: string): string =>
  addDays(today, 1 - FREE_MEMORY_DAYS);
