/** Answers in whole steps can all be the same, and would then look too sure. */
const LEAST_VARIANCE = 0.5;
const CLEAR_LEAD = 0.3;
/** Chance alone gives this about once in a hundred comparisons. */
export const SURE = 2.5;

export const getAverage = (values: number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

/** How far the average can be off, squared. */
const getError = (values: number[]): number => {
  const average = getAverage(values);
  const squares = values.reduce(
    (sum, value) => sum + (value - average) ** 2,
    0,
  );
  const variance = squares / Math.max(1, values.length - 1);

  return Math.max(LEAST_VARIANCE, variance) / values.length;
};

/**
How many times larger the difference between two groups of answers is than what
chance explains. Below zero, the second one felt longer.
*/
export const getCertainty = (a: number[], b: number[]): number =>
  (getAverage(a) - getAverage(b)) / Math.sqrt(getError(a) + getError(b));

/** Whether two groups of answers differ enough to say so. */
export const isClear = (a: number[], b: number[], least = SURE): boolean =>
  Math.abs(getAverage(a) - getAverage(b)) >= CLEAR_LEAD &&
  Math.abs(getCertainty(a, b)) >= least;
