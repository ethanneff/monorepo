import { now } from '@shared/time';
import { useCallback, useState } from 'react';
import { Linking } from 'react-native';
import { usePermission } from '@/permission';
import { describeFailure } from '@/reminders/describeFailure';
import { formatTime } from '@/reminders/formatTime';
import { planReminders } from '@/reminders/plan';
import { TimePicker } from '@/reminders/TimePicker';
import { useStretch } from '@/store/store';
import { type Reminder } from '@/store/types';
import { ActionButton } from '@/ui/ActionButton';
import { Notice } from '@/ui/Notice';
import { Page } from '@/ui/Page';
import { ReminderPreview } from './ReminderPreview';
import { useStep } from './useStep';

const NINE = { hour: 9, minute: 0 };

const FAILED =
  'Your phone didn’t take the reminder. You can try again, or go on and turn it on later in You.';

const openSettings = () => {
  void Linking.openSettings();
};

const handleChange = (time: Reminder) => {
  useStretch.getState().actions.setReminderDraft(time);
};

export const ReminderTimeScreen = () => {
  const time = useStretch(
    ({ reminder = NINE, reminderDraft = reminder }) => reminderDraft,
  );
  const { permission, tries, turnOn } = usePermission();
  const [isAsking, setIsAsking] = useState(false);
  const [wasBlocked, setWasBlocked] = useState(false);
  const isBlocked = wasBlocked && permission === 'denied';
  const hasFailed = tries > 0 && !isBlocked;
  const moveOn = useStep('reminder');
  // Without the first memory, as a note about yesterday makes no sense today.
  const [note] = planReminders({
    entries: [],
    now: now(),
    reminder: NINE,
  });

  const handleRemind = useCallback(async () => {
    useStretch.getState().actions.setReminder(time);

    // The phone asks only once. After an earlier no, a tap would do nothing.
    if (permission === 'denied') {
      setWasBlocked(true);

      return;
    }

    setIsAsking(true);
    const result = await turnOn();
    setIsAsking(false);

    if (result !== 'failed') {
      moveOn();
    }
  }, [moveOn, permission, time, turnOn]);

  /** On without a reminder that comes, but with the time that is chosen now. */
  const handleGoOn = useCallback(() => {
    useStretch.getState().actions.setReminder(time);
    moveOn();
  }, [moveOn, time]);

  const handleSkip = useCallback(() => {
    const { actions } = useStretch.getState();

    actions.setReminder(undefined);
    // For later, when they turn it on in You.
    actions.setReminderDraft(time);
    moveOn();
  }, [moveOn, time]);

  return (
    <Page
      footer={
        isBlocked ? (
          <ActionButton
            onPress={handleGoOn}
            title="Continue"
          />
        ) : (
          <ActionButton
            loading={isAsking}
            onPress={handleRemind}
            title={hasFailed ? 'Try again' : `Remind me at ${formatTime(time)}`}
          />
        )
      }
      lead="New things are easy to forget on a busy day. We’ll send one short note a day."
      second={
        isBlocked ? undefined : (
          <ActionButton
            disabled={isAsking}
            kind="quiet"
            onPress={hasFailed ? handleGoOn : handleSkip}
            title={hasFailed ? 'Continue' : 'Not now'}
          />
        )
      }
      title="When should we nudge you?"
    >
      <TimePicker
        onChange={handleChange}
        value={time}
      />
      {isBlocked ? (
        <Notice
          action={{ onPress: openSettings, title: 'Open settings' }}
          text="Your phone is blocking notifications from Oddquest. You can allow them in its settings, now or later."
          tone="error"
        />
      ) : null}
      {hasFailed ? (
        <Notice
          text={
            tries === 1
              ? FAILED
              : `${describeFailure(tries)} You can also go on and turn it on later in You.`
          }
          tone="error"
        />
      ) : null}
      {isBlocked || hasFailed ? null : (
        <ReminderPreview
          body={note.body}
          title={note.title}
        />
      )}
    </Page>
  );
};
