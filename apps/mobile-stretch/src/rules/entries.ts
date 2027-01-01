import type { Entry, Rating } from '../types';

/** What a day counts as when nobody said how long it felt. */
const UNANSWERED: Rating = 3;

export const isFinished = (entry: Entry): boolean =>
  entry.status === 'done' && entry.deletedAt === undefined;

/** How long a finished day felt. The middle when nobody said. */
export const getLength = ({ longer = UNANSWERED }: Entry): Rating => longer;
