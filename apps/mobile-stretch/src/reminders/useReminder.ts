import { useCallback } from 'react';
import { usePermission } from '@/permission';
import { usePlanFailed } from '@/reminders';
import { useStretch } from '@/store/store';
import { type Reminder } from '@/store/types';

const NINE: Reminder = { hour: 9, minute: 0 };

/**
How the daily reminder stands on this phone:

- `on`: it will come.
- `off`: nobody wants it.
- `unasked`: it is wanted, but this phone still has to be asked. That is so after
  signing in on a new phone, and on Android after the first no.
- `blocked`: it is wanted, and only the phone's settings can allow it.
- `failed`: it is wanted and not blocked, but the phone did not take it.
*/
export type ReminderStatus = 'blocked' | 'failed' | 'off' | 'on' | 'unasked';

const getStatus = (
  isWanted: boolean,
  permission: 'denied' | 'granted' | 'unasked',
  hasFailed: boolean,
): ReminderStatus => {
  if (!isWanted) {
    return 'off';
  }

  if (permission === 'denied') {
    return 'blocked';
  }

  if (hasFailed) {
    return 'failed';
  }

  return permission === 'granted' ? 'on' : 'unasked';
};

/**
The daily reminder for a screen. It comes only while `status` is `on`.
`status` is left out until the phone has answered.
*/
export const useReminder = (): {
  /** Wants it, and may ask the phone. */
  retry: () => Promise<void>;
  /** Changes the time, whether the reminder is on or not. */
  setTime: (time: Reminder) => void;
  status?: ReminderStatus;
  /** The time that is chosen, or that would be. */
  time: Reminder;
  /** Turns it off when it is on, or when the phone did not take it. Otherwise as `retry`. */
  toggle: () => Promise<void>;
  /** How often in a row the phone did not take it here. */
  tries: number;
} => {
  const reminder = useStretch((state) => state.reminder);
  const draft = useStretch((state) => state.reminderDraft);
  const hasFailed = usePlanFailed();
  const { permission, tries, turnOn } = usePermission();
  const time = reminder ?? draft ?? NINE;
  const status =
    permission && getStatus(reminder !== undefined, permission, hasFailed);

  const retry = useCallback(async () => {
    useStretch.getState().actions.setReminder(time);
    await turnOn();
  }, [time, turnOn]);

  const toggle = useCallback(async () => {
    const { actions } = useStretch.getState();

    if (status === 'on' || status === 'failed') {
      actions.setReminder(undefined);
      // The time comes back when someone turns the reminder on again.
      actions.setReminderDraft(time);

      return;
    }

    await retry();
  }, [retry, status, time]);

  const setTime = useCallback(
    (next: Reminder) => {
      const { actions } = useStretch.getState();

      if (reminder) {
        actions.setReminder(next);
      } else {
        actions.setReminderDraft(next);
      }
    },
    [reminder],
  );

  return { retry, setTime, status, time, toggle, tries };
};
