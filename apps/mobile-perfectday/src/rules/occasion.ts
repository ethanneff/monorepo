import { type Rows } from '@/types';
import { getDoneDays } from './blocks';
import { isReturn } from './level';

const MILESTONES = new Set([7, 30, 100, 200, 365, 500, 1000]);

/** What makes the first finished block of a day more than an ordinary one. */
export const getOccasion = (
  state: Pick<Rows, 'steps' | 'ticks'>,
  today: string,
): undefined | { days: number; kind: 'milestone' | 'return' } => {
  const done = getDoneDays(state);

  if (done.filter((day) => day === today).length !== 1) {
    return undefined;
  }

  const days = new Set(done).size;

  if (MILESTONES.has(days)) {
    return { days, kind: 'milestone' };
  }

  return isReturn(state, today) ? { days, kind: 'return' } : undefined;
};
