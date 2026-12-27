import { describe, expect, it, jest } from '@jest/globals';
import {
  cancelScheduledNotificationAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { expoNotifications } from '../expoNotifications';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 5 },
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('daily')),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
}));

const reminder = {
  body: 'One new thing',
  hour: 9,
  id: 'daily',
  minute: 0,
  title: 'Stretch',
};

describe('expoNotifications', () => {
  it('schedules a daily reminder under its own id', async () => {
    expect.assertions(2);

    await expect(expoNotifications().setDaily(reminder)).resolves.toBe(
      'granted',
    );
    expect(scheduleNotificationAsync).toHaveBeenCalledWith({
      content: { body: 'One new thing', title: 'Stretch' },
      identifier: 'daily',
      trigger: {
        channelId: 'reminders',
        hour: 9,
        minute: 0,
        type: SchedulableTriggerInputTypes.DAILY,
      },
    });
  });

  it('creates the android channel before asking permission', async () => {
    expect.assertions(1);

    const order: string[] = [];
    jest.mocked(setNotificationChannelAsync).mockImplementationOnce(() => {
      order.push('channel');
      return Promise.resolve(null);
    });
    jest.mocked(requestPermissionsAsync).mockImplementationOnce(() => {
      order.push('permission');
      return Promise.resolve({ granted: true } as never);
    });

    await expoNotifications().setDaily(reminder);

    expect(order).toStrictEqual(['channel', 'permission']);
  });

  it('returns denied without scheduling', async () => {
    expect.assertions(2);

    jest
      .mocked(requestPermissionsAsync)
      .mockResolvedValueOnce({ granted: false } as never);

    await expect(expoNotifications().setDaily(reminder)).resolves.toBe(
      'denied',
    );
    expect(scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('cancels by id', async () => {
    expect.assertions(1);

    await expoNotifications().cancel('daily');

    expect(cancelScheduledNotificationAsync).toHaveBeenCalledWith('daily');
  });
});
