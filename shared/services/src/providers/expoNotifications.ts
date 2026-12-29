import {
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  type NotificationContentInput,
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

/** An iPhone keeps to the clock by itself when it is given no moment. */
const getClockTrigger = ({
  day: date,
  ...clock
}: NonNullable<OneTimeReminder['clock']>) => {
  const [year, month, day] = date.split('-').map(Number);
  return {
    ...clock,
    day,
    month,
    repeats: false,
    type: SchedulableTriggerInputTypes.CALENDAR,
    year,
  } as const;
};

export const expoNotifications = (): RemindersProvider => {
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
    setDaily: ({ hour, minute, ...reminder }) =>
      schedule(reminder, {
        channelId: CHANNEL_ID,
        hour,
        minute,
        type: SchedulableTriggerInputTypes.DAILY,
      }),
    setOnce: async ({ at, clock, ...reminder }) => {
      const isFuture = at > Date.now();
      if (!isFuture) {
        throw new Error(`Reminder ${reminder.id} is not in the future`);
      }
      if (clock && Platform.OS === 'ios') {
        return schedule(reminder, getClockTrigger(clock));
      }
      return schedule(
        // Android alarms are moments. The app's receiver moves them by this.
        { ...reminder, ...(clock && { data: { clock: toText(clock) } }) },
        {
          channelId: CHANNEL_ID,
          date: at,
          type: SchedulableTriggerInputTypes.DATE,
        },
      );
    },
  };
};
