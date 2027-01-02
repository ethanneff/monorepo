import { getIsPlus } from '@/plus/access';
import { canStartBlock } from '@/rules/access';
import { useDay } from '@/store/store';
import { tell } from '@/ui/confirm';

/** Starts a paused block again, opens Plus for it, or says why it has to wait. */
export const resumeBlock = (blockId: string, openPlus: () => void): void => {
  if (!canStartBlock(useDay.getState(), getIsPlus())) {
    openPlus();
  } else if (useDay.getState().actions.pauseBlock(blockId, false) === 'full') {
    tell(
      'Three blocks at a time',
      'You’re learning three others. This one can start again once one of them runs well.',
    );
  }
};
