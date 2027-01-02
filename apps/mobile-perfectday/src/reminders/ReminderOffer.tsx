import { View } from '@shared/components';
import { useCallback, useState } from 'react';
import { useDay } from '@/store/store';
import { type Clock } from '@/types';
import { BigButton } from '@/ui/BigButton';
import { Panel } from '@/ui/Panel';
import { TimeField } from '@/ui/TimeField';
import { ReminderBlocked } from './ReminderBlocked';
import { useReminder } from './useReminder';

type Properties = { readonly blockId: string; readonly start: Clock };

/** After the first finished block: a reminder for it, or not. */
export const ReminderOffer = ({ blockId, start }: Properties) => {
  const [isGone, setIsGone] = useState(false);
  const time = useDay((state) => state.blocks[blockId].remindAt);
  const { change, isBlocked } = useReminder(blockId);
  const close = useCallback(() => {
    setIsGone(true);
  }, []);

  if (isGone) {
    return null;
  }

  return (
    <View gap={10}>
      {time ? null : (
        <Panel
          detail="One a day at a time you pick, and none once the block is done."
          title="Want a reminder tomorrow?"
        />
      )}
      <TimeField
        onChange={change}
        start={start}
        time={time}
      />
      {isBlocked ? <ReminderBlocked /> : null}
      {time ? null : (
        <BigButton
          label="No, thanks"
          onPress={close}
          small
          tone="quiet"
        />
      )}
    </View>
  );
};
