import {
  cancelScheduledNotificationAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
} from 'expo-notifications';
import { type RemindersProvider } from '../types';
import { askNotificationPermission } from './notificationPermission';

const CHANNEL_ID = 'reminders';

export const expoNotifications = (): RemindersProvider => ({
  cancel: async (id) => {
    await cancelScheduledNotificationAsync(id);
  },
  setDaily: async ({ body, hour, id, minute, title }) => {
    const isGranted = await askNotificationPermission(CHANNEL_ID, 'Reminders');
    if (!isGranted) return 'denied';
    // Reusing an ID replaces the earlier reminder.
    await scheduleNotificationAsync({
      content: { body, title },
      identifier: id,
      trigger: {
        channelId: CHANNEL_ID,
        hour,
        minute,
        type: SchedulableTriggerInputTypes.DAILY,
      },
    });
    return 'granted';
  },
});
