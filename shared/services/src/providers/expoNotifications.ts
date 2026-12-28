import {
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  type SchedulableNotificationTriggerInput,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
} from 'expo-notifications';
import { type RemindersProvider } from '../types';
import { createTaps } from './expoNotifications.taps';
import {
  createPermissionRequest,
  getNotificationPermission,
} from './notificationPermission';

const CHANNEL_ID = 'reminders';

export const expoNotifications = (): RemindersProvider => {
  const askPermission = createPermissionRequest(CHANNEL_ID, 'Reminders');

  const schedule = async (
    { body, id, title }: { body: string; id: string; title: string },
    trigger: SchedulableNotificationTriggerInput,
  ) => {
    if (!(await askPermission())) return 'denied';
    // Reusing an ID replaces the earlier reminder.
    await scheduleNotificationAsync({
      content: { body, title },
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
    getPermission: getNotificationPermission,
    onOpen: createTaps(),
    setDaily: ({ hour, minute, ...reminder }) =>
      schedule(reminder, {
        channelId: CHANNEL_ID,
        hour,
        minute,
        type: SchedulableTriggerInputTypes.DAILY,
      }),
    setOnce: async ({ at, ...reminder }) => {
      const isFuture = at > Date.now();
      if (!isFuture) {
        throw new Error(`Reminder ${reminder.id} is not in the future`);
      }
      return schedule(reminder, {
        channelId: CHANNEL_ID,
        date: at,
        type: SchedulableTriggerInputTypes.DATE,
      });
    },
  };
};
