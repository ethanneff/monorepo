import {
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  type NotificationContentInput,
  type NotificationRequest,
  type SchedulableNotificationTriggerInput,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';
import { type OneTimeReminder, type RemindersProvider } from '../types';
import { createTaps } from './expoNotifications.taps';
import {
  createPermissionRequest,
  getNotificationPermission,
} from './notificationPermission';

const CHANNEL_ID = 'reminders';

const pad = (part: number) => String(part).padStart(2, '0');

const toText = ({ day, hour, minute }: NonNullable<OneTimeReminder['clock']>) =>
  `${day}T${pad(hour)}:${pad(minute)}`;

type Options = {
  /**
  Sets a reminder on an iPhone for a day and time on its clock. Without it, one
  comes at the same moment after a flight. See `modules/local-reminders` in Oddquest.
  */
  setOnClock?: (
    reminder: ReturnType<typeof getParts> & {
      body: string;
      data: Record<string, unknown>;
      id: string;
      title: string;
    },
  ) => Promise<void>;
};

const getParts = ({
  day: date,
  ...clock
}: NonNullable<OneTimeReminder['clock']>) => {
  const [year, month, day] = date.split('-').map(Number);
  return { ...clock, day, month, year };
};

/**
What tells one plan from another. Android alarms are moments, and the app's
receiver moves them by `clock` after a flight.
*/
const getData = ({ at, clock }: OneTimeReminder) =>
  clock ? { clock: toText(clock) } : { at };

const isSame = (
  { content, identifier, trigger }: NotificationRequest,
  reminder: OneTimeReminder,
) => {
  const { at, body, id, title } = reminder;
  const isOnTime =
    !trigger || !('value' in trigger) || Number(trigger.value) === at;
  return (
    identifier === id &&
    content.title === title &&
    content.body === body &&
    JSON.stringify(content.data) === JSON.stringify(getData(reminder)) &&
    isOnTime
  );
};

export const expoNotifications = ({
  setOnClock,
}: Options = {}): RemindersProvider => {
  const askPermission = createPermissionRequest(CHANNEL_ID, 'Reminders');

  const schedule = async (
    { id, ...content }: NotificationContentInput & { id: string },
    trigger: SchedulableNotificationTriggerInput,
  ) => {
    if (!(await askPermission())) return 'denied';
    // Reusing an ID replaces the earlier reminder.
    await scheduleNotificationAsync({
      content,
      identifier: id,
      trigger,
    });
    return 'granted';
  };

  const setOnce = async (reminder: OneTimeReminder) => {
    const { at, body, clock, id, title } = reminder;
    const isFuture = at > Date.now();
    if (!isFuture) throw new Error(`Reminder ${id} is not in the future`);
    const content = { body, data: getData(reminder), id, title };
    if (clock && setOnClock && Platform.OS === 'ios') {
      if (!(await askPermission())) return 'denied';
      await setOnClock({ ...content, ...getParts(clock) });
      return 'granted';
    }
    return schedule(content, {
      channelId: CHANNEL_ID,
      date: at,
      type: SchedulableTriggerInputTypes.DATE,
    });
  };

  return {
    cancel: async (id) => {
      await cancelScheduledNotificationAsync(id);
    },
    cancelAll: async (prefix) => {
      const scheduled = await getAllScheduledNotificationsAsync();
      await Promise.all(
        scheduled
          .filter(({ identifier }) => identifier.startsWith(prefix))
          .map(({ identifier }) =>
            cancelScheduledNotificationAsync(identifier),
          ),
      );
    },
    getPermission: () => getNotificationPermission(CHANNEL_ID),
    onOpen: createTaps(),
    plan: async (prefix, reminders) => {
      const scheduled = await getAllScheduledNotificationsAsync();
      const old = scheduled.filter(({ identifier }) =>
        identifier.startsWith(prefix),
      );
      const answers = await Promise.all(
        reminders
          .filter((reminder) => old.every((other) => !isSame(other, reminder)))
          .map((reminder) => setOnce(reminder)),
      );
      if (answers.includes('denied')) return 'denied';
      const wanted = new Set(reminders.map(({ id }) => id));
      await Promise.all(
        old
          .filter(({ identifier }) => !wanted.has(identifier))
          .map(({ identifier }) =>
            cancelScheduledNotificationAsync(identifier),
          ),
      );
      return 'granted';
    },
    setDaily: ({ hour, minute, ...reminder }) =>
      schedule(reminder, {
        channelId: CHANNEL_ID,
        hour,
        minute,
        type: SchedulableTriggerInputTypes.DAILY,
      }),
    setOnce,
  };
};
