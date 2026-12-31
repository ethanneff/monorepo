import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { formatTime } from '@/reminders/formatTime';
import { type ReminderStatus, useReminder } from '@/reminders/useReminder';
import { type Reminder } from '@/store/types';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';

/** Why it won't come although someone wants it. */
const reasons: Partial<Record<ReminderStatus, string>> = {
  blocked: 'Your phone is blocking it',
  failed: 'Not set yet. Your phone didn’t take it',
  unasked: 'Your phone hasn’t allowed it yet',
};

/** Nothing until the phone has answered. */
const describe = (
  time: Reminder,
  status?: ReminderStatus,
): { detail?: string; value?: string } => {
  if (status === undefined) return {};

  return {
    detail: reasons[status],
    // The switch behind it is on after a failure, so this can't say it is off.
    value: status === 'on' || status === 'failed' ? formatTime(time) : 'Off',
  };
};

/** The daily reminder in You: its time, and why when it won't come. */
export const ReminderRow = () => {
  const navigation = useAppNavigation();
  const { status, time } = useReminder();
  const { detail, value } = describe(time, status);

  const handlePress = useCallback(() => {
    navigation.navigate('Reminder');
  }, [navigation]);

  return (
    <ListRow
      detail={detail}
      icon={icons.reminder}
      onPress={handlePress}
      title="Daily reminder"
      value={value}
    />
  );
};
