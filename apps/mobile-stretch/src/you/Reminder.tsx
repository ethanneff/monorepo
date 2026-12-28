import { useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { turnOnReminders } from '@/reminders';
import { TimePicker } from '@/reminders/TimePicker';
import { useStretch } from '@/store/store';
import { type StretchState } from '@/store/types';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { usePermission } from './usePermission';

type Time = NonNullable<StretchState['reminder']>;

const NINE: Time = { hour: 9, minute: 0 };

const openSettings = () => {
  void Linking.openSettings();
};

const setTime = (time: Time | undefined) => {
  useStretch.getState().actions.setReminder(time);
};

export const ReminderScreen = () => {
  const reminder = useStretch((state) => state.reminder);
  const { check, permission } = usePermission();
  // The time comes back when someone turns the reminder off and on.
  const [last, setLast] = useState(reminder ?? NINE);
  const isBlocked = permission === 'denied';

  const handleChange = useCallback((time: Time) => {
    setLast(time);
    setTime(time);
  }, []);

  const handleToggle = useCallback(async () => {
    if (reminder && !isBlocked) {
      setTime(undefined);

      return;
    }

    setTime(last);
    await turnOnReminders();
    await check();
  }, [check, isBlocked, last, reminder]);

  return (
    <Page
      lead="One short note when a challenge is ready. Never more than one a day."
      title="Daily reminder"
    >
      <ListRow
        icon="bell-outline"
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
