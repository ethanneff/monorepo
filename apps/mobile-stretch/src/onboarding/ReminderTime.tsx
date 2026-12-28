import { Fragment, useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { turnOnReminders } from '@/reminders';
import { formatTime } from '@/reminders/formatTime';
import { TimePicker } from '@/reminders/TimePicker';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { useStep } from './useStep';

const NINE = { hour: 9, minute: 0 };

const openSettings = () => {
  void Linking.openSettings();
};

const isBlocked = async (): Promise<boolean> => {
  try {
    return (await services.reminders.getPermission()) === 'denied';
  } catch {
    return false;
  }
};

export const ReminderTimeScreen = () => {
  const [time, setTime] = useState(
    () => useStretch.getState().reminder ?? NINE,
  );
  const [state, setState] = useState<'asking' | 'blocked' | 'idle'>('idle');
  const moveOn = useStep('reminder');

  const handleRemind = useCallback(async () => {
    setState('asking');
    useStretch.getState().actions.setReminder(time);

    // The phone asks only once. After an earlier no, a tap would do nothing.
    if (await isBlocked()) {
      setState('blocked');

      return;
    }

    await turnOnReminders();
    setState('idle');
    moveOn();
  }, [moveOn, time]);

  const handleSkip = useCallback(() => {
    useStretch.getState().actions.setReminder(undefined);
    moveOn();
  }, [moveOn]);

  return (
    <Page
      footer={
        state === 'blocked' ? (
          <ActionButton
            onPress={moveOn}
            title="Continue"
          />
        ) : (
          <Fragment>
            <ActionButton
              loading={state === 'asking'}
              onPress={handleRemind}
              title={`Remind me at ${formatTime(time)}`}
            />
            <ActionButton
              disabled={state === 'asking'}
              kind="quiet"
              onPress={handleSkip}
              title="No reminders for now"
            />
          </Fragment>
        )
      }
      lead="A busy day is easy to get lost in, so we’ll send one short note when a challenge is ready. Never more than one a day."
      title="When should we nudge you?"
    >
      <TimePicker
        onChange={setTime}
        value={time}
      />
      {state === 'blocked' ? (
        <Notice
          action={{ onPress: openSettings, title: 'Open settings' }}
          text="Your phone is blocking notifications from Stretch. You can allow them in its settings, now or later."
          tone="error"
        />
      ) : null}
    </Page>
  );
};
