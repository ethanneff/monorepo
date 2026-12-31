import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { useReminderMissing } from '@/reminders/useReminderMissing';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';

/** Says that the daily reminder someone wants is not set, and leads to it. */
export const ReminderRow = () => {
  const navigation = useAppNavigation();
  const isMissing = useReminderMissing();

  const handlePress = useCallback(() => {
    navigation.navigate('Reminder');
  }, [navigation]);

  return isMissing ? (
    <ListRow
      detail="Your phone didn’t take it. Have a look"
      icon={icons.reminder}
      onPress={handlePress}
      title="Your daily reminder isn’t set"
    />
  ) : null;
};
