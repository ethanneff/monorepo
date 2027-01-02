import { type Rows } from '@/types';
import { type PlusAnswer } from './access';
import { compareDays, getDoneDays } from './blocks';

/**
How often someone finished what Plus opened in their free time: blocks that began
since then. The free block would have gone on anyway, so it doesn't count.
*/
export const countTrial = (
  state: Pick<Rows, 'blocks' | 'steps' | 'ticks'> & { plus?: PlusAnswer },
): number => {
  const since = state.plus?.trialSince;

  return since === undefined
    ? 0
    : Object.values(state.blocks)
        .sort((a, b) => compareDays(a.startedOn, b.startedOn))
        // The first one is the free one, also for someone who bought on day one.
        .filter(({ startedOn }, index) => index > 0 && startedOn >= since)
        .flatMap(({ id }) => getDoneDays(state, id)).length;
};
