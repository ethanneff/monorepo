import { useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { TimePicker } from '@/reminders/TimePicker';
import { type ReminderStatus, useReminder } from '@/reminders/useReminder';
import { icons } from '@/ui/icons';
import { ListRow } from '@/ui/ListRow';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';

const openSettings = () => {
  void Linking.openSettings();
};

/** Why a reminder that someone wants won't come. */
const problems: Partial<
  Record<ReminderStatus, { action: string; text: string }>
> = {
  blocked: {
    action: 'Open settings',
    text: 'Your phone is blocking notifications from Oddquest. Allow them in its settings to be reminded.',
  },
  failed: {
    action: 'Try again',
    text: 'Your phone didn’t take the reminder, so it won’t come yet.',
  },
  unasked: {
    action: 'Allow reminders',
    text: 'This phone hasn’t allowed Oddquest to remind you, so nothing comes yet.',
  },
};

export const ReminderScreen = () => {
  const { setTime, status, time, toggle } = useReminder();
  // Until a tap, the reason is part of the page and not an answer.
  const [hasTapped, setHasTapped] = useState(false);
  const problem = status && problems[status];
  const isWanted = status !== undefined && status !== 'off';

  const handleToggle = useCallback(async () => {
    await toggle();
    setHasTapped(true);
  }, [toggle]);

  return (
    <Page
      lead="One short note when a challenge is ready. Never more than one a day."
      title="Daily reminder"
    >
      <ListRow
        icon={icons.reminder}
        isOn={status === 'on'}
        onPress={handleToggle}
        title="Remind me every day"
      />
      {problem ? (
        <Notice
          action={{
            onPress: status === 'blocked' ? openSettings : handleToggle,
            title: problem.action,
          }}
          isNew={hasTapped}
          text={problem.text}
        />
      ) : null}
      {isWanted && status !== 'blocked' ? (
        <TimePicker
          onChange={setTime}
          value={time}
        />
      ) : null}
    </Page>
  );
};
