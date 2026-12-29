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
- `failed`: it is wanted and allowed, but the phone did not take it.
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

  if (permission !== 'granted') {
    return permission === 'denied' ? 'blocked' : 'unasked';
  }

  return hasFailed ? 'failed' : 'on';
};

/**
The daily reminder for a screen. Show it as on only while `status` is `on`.
`status` is left out until the phone has answered.
*/
export const useReminder = (): {
  /** Changes the time, whether the reminder is on or not. */
  setTime: (time: Reminder) => void;
  status?: ReminderStatus;
  /** The time that is chosen, or that would be. */
  time: Reminder;
  /** Turns it off when it is on. Otherwise wants it, and may ask the phone. */
  toggle: () => Promise<void>;
} => {
  const reminder = useStretch((state) => state.reminder);
  const draft = useStretch((state) => state.reminderDraft);
  const hasFailed = usePlanFailed();
  const { permission, turnOn } = usePermission();
  const time = reminder ?? draft ?? NINE;
  const status =
    permission && getStatus(reminder !== undefined, permission, hasFailed);

  const toggle = useCallback(async () => {
    const { actions } = useStretch.getState();

    if (status === 'on') {
      actions.setReminder(undefined);
      // The time comes back when someone turns the reminder on again.
      actions.setReminderDraft(time);

      return;
    }

    actions.setReminder(time);
    await turnOn();
  }, [status, time, turnOn]);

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

  return { setTime, status, time, toggle };
};
