import { useCallback } from 'react';
import { Linking } from 'react-native';
import { Panel } from '@/ui/Panel';

/** Says that the phone blocks reminders, and opens its settings. */
export const ReminderBlocked = () => {
  const open = useCallback(() => {
    void Linking.openSettings();
  }, []);

  return (
    <Panel
      action="Open settings"
      detail="The time is saved. Reminders only come once you allow them."
      onPress={open}
      title="Your phone blocks notifications"
      tone="chart3"
    />
  );
};
