import { useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { now } from '@/clock';
import { turnOnReminders } from '@/reminders';
import { formatTime } from '@/reminders/formatTime';
import { planReminders } from '@/reminders/plan';
import { TimePicker } from '@/reminders/TimePicker';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { FooterActions } from '@/ui/FooterActions';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { ReminderPreview } from './ReminderPreview';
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
  const entries = useStretch((store) => store.entries);
  const [note] = planReminders({
    entries: Object.values(entries),
    now: now(),
    reminder: NINE,
  });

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
          <FooterActions
            main={
              <ActionButton
                loading={state === 'asking'}
                onPress={handleRemind}
                title={`Remind me at ${formatTime(time)}`}
              />
            }
            second={
              <ActionButton
                disabled={state === 'asking'}
                kind="quiet"
                onPress={handleSkip}
                title="Not now"
              />
            }
          />
        )
      }
      lead="New things are easy to forget on a busy day. We’ll send one short note a day."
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
      ) : (
        <ReminderPreview
          body={note.body}
          title={note.title}
        />
      )}
    </Page>
  );
};
