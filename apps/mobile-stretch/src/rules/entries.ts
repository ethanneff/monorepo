import type { Entry } from '../types';

export const isFinished = (entry: Entry): boolean =>
  entry.status === 'done' && entry.deletedAt === undefined;
