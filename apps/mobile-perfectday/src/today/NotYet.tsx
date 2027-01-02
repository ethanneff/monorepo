import { useMemo } from 'react';
import { ReminderOffer } from '@/reminders/ReminderOffer';
import { getUsualTime } from '@/rules/due';
import { useDay } from '@/store/store';

/** For someone who chose a block but isn't where they can do it: a reminder. */
export const NotYet = ({ blockId }: { readonly blockId: string }) => {
  // Whoever turned it on here still sees what they picked.
  const hadTime = useMemo(
    () => useDay.getState().blocks[blockId].remindAt !== undefined,
    [blockId],
  );

  return hadTime ? null : (
    <ReminderOffer
      blockId={blockId}
      detail="Get one reminder a day, at a time you pick. It stops once the block is done."
      start={getUsualTime(blockId)}
      title="Not the right time?"
    />
  );
};
