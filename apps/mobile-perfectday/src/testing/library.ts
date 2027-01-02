import { type LibraryBlock, type LibraryStep } from '@/library/blocks';

/** Whether a step says why, and where that comes from unless it is comfort. */
export const isProven = ({ evidence, source, why }: LibraryStep): boolean =>
  why.length >= 10 &&
  (evidence === 'comfort'
    ? source === undefined
    : source?.startsWith('https://') === true);

/** Whether a block begins with one to three core steps, and no others. */
export const startsSmall = ({ steps }: LibraryBlock): boolean => {
  const count = steps.filter(({ isCore }) => isCore).length;

  return (
    count >= 1 &&
    count <= 3 &&
    steps.slice(0, count).every(({ isCore }) => isCore)
  );
};
