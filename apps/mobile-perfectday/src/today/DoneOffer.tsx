import { useCallback, useMemo, useState } from 'react';
import { supabase } from '@/data/client';
import { useAccount } from '@/data/status';
import { ReminderOffer } from '@/reminders/ReminderOffer';
import { getDoneDays } from '@/rules/blocks';
import { getUsualTime } from '@/rules/due';
import { countLately } from '@/rules/ramp';
import { useDay } from '@/store/store';
import { SaveOffer } from './SaveOffer';

/** Finished blocks after which there is more to lose than the time before. */
const MOMENTS = new Set([1, 7, 30, 100]);

/**
One offer at most after a finished block: first a reminder, since it does most to
bring people back, and then a place to keep the days.
*/
export const DoneOffer = ({
  blockId,
  today,
}: {
  readonly blockId: string;
  readonly today: string;
}) => {
  const state = useDay();
  const account = useAccount();
  const [isAnswered, setIsAnswered] = useState(false);
  const answer = useCallback(() => {
    setIsAnswered(true);
  }, []);
  // Whoever turned it on here still sees what they picked.
  const hadTime = useMemo(
    () => useDay.getState().blocks[blockId].remindAt !== undefined,
    [blockId],
  );

  if (!hadTime && !isAnswered && countLately(state, blockId, today) <= 1) {
    return (
      <ReminderOffer
        blockId={blockId}
        onClose={answer}
        start={getUsualTime(blockId)}
      />
    );
  }

  return supabase &&
    account.state === 'signedOut' &&
    MOMENTS.has(getDoneDays(state).length) ? (
    <SaveOffer />
  ) : null;
};
