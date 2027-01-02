import { useDay } from '@/store/store';
import { tell } from '@/ui/confirm';

/** Starts a paused block again, or says why it has to wait. */
export const resumeBlock = (blockId: string): void => {
  if (useDay.getState().actions.pauseBlock(blockId, false) === 'full') {
    tell(
      'Three blocks at a time',
      'You’re learning three others. This one can start again once one of them runs well.',
    );
  }
};
