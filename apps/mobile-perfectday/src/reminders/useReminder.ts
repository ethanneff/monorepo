import { useCallback, useState } from 'react';
import { useDay } from '@/store/store';
import { type Clock } from '@/types';
import { turnOnReminders } from './reminders';

/**
The reminder of a block. `isBlocked` once the phone refused, which only its own
settings can change.
*/
export const useReminder = (
  blockId: string,
): { change: (time: Clock | undefined) => void; isBlocked: boolean } => {
  const [isBlocked, setIsBlocked] = useState(false);

  const change = useCallback(
    (time: Clock | undefined) => {
      const { actions, blocks } = useDay.getState();

      actions.editBlock(blockId, { ...blocks[blockId], remindAt: time });

      if (!time) {
        setIsBlocked(false);

        return;
      }

      const ask = async (): Promise<void> => {
        setIsBlocked((await turnOnReminders()) === 'denied');
      };

      void ask();
    },
    [blockId],
  );

  return { change, isBlocked };
};
