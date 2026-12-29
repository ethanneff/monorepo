import { useCallback } from 'react';
import { Linking } from 'react-native';
import { usePermission } from '@/permission';
import { TimePicker } from '@/reminders/TimePicker';
import { useStretch } from '@/store/store';
import { type Reminder } from '@/store/types';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';

const NINE: Reminder = { hour: 9, minute: 0 };

const openSettings = () => {
  void Linking.openSettings();
};

const handleChange = (time: Reminder) => {
  useStretch.getState().actions.setReminder(time);
};

export const ReminderScreen = () => {
  const reminder = useStretch((state) => state.reminder);
  const draft = useStretch((state) => state.reminderDraft);
  const { permission, turnOn } = usePermission();
  const isBlocked = permission === 'denied';

  const handleToggle = useCallback(async () => {
    const { actions } = useStretch.getState();

    if (reminder && !isBlocked) {
      actions.setReminder(undefined);
      // The time comes back when someone turns the reminder on again.
      actions.setReminderDraft(reminder);

      return;
    }

    actions.setReminder(reminder ?? draft ?? NINE);
    await turnOn();
  }, [draft, isBlocked, reminder, turnOn]);

  return (
    <Page
      lead="One short note when a challenge is ready. Never more than one a day."
      title="Daily reminder"
    >
      <ListRow
        icon={icons.reminder}
        isOn={reminder !== undefined && !isBlocked}
        onPress={handleToggle}
        title="Remind me every day"
      />
      {isBlocked ? (
        <Notice
          action={{ onPress: openSettings, title: 'Open settings' }}
          isNew
          text="Your phone is blocking notifications from Stretch. Allow them in its settings to be reminded."
        />
      ) : null}
      {reminder && !isBlocked ? (
        <TimePicker
          onChange={handleChange}
          value={reminder}
        />
      ) : null}
    </Page>
  );
};
