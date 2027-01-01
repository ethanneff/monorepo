import { useCallback, useState } from 'react';
import { formatTime } from '@/reminders/formatTime';
import { useReminder } from '@/reminders/useReminder';
import { ActionButton } from '@/ui/ActionButton';
import { Page } from '@/ui/Page';

/**
For someone whose days just came to a new phone. Their reminder came along, but
each phone has to allow it, and nothing would say that it doesn't come here.
*/
export const ReminderStep = ({
  onContinue,
}: {
  readonly onContinue: () => void;
}) => {
  const { time, toggle } = useReminder();
  const [isAsking, setIsAsking] = useState(false);

  const handleRemind = useCallback(async () => {
    setIsAsking(true);
    await toggle();
    onContinue();
  }, [onContinue, toggle]);

  return (
    <Page
      footer={
        <ActionButton
          loading={isAsking}
          onPress={handleRemind}
          title={`Remind me at ${formatTime(time)}`}
        />
      }
      isNew
      lead="You had a daily reminder. This phone has to allow it before it can come here too."
      second={
        <ActionButton
          disabled={isAsking}
          kind="quiet"
          onPress={onContinue}
          title="Not on this phone"
        />
      }
      title="Your days are back"
    />
  );
};
