/** How many extra challenges someone with Stretch+ can start in a day. */
export const EXTRAS_A_DAY = 3;

/** How many times a day's challenge can be swapped. */
export const getSwapLimit = (isPlus: boolean): number => (isPlus ? 3 : 1);
