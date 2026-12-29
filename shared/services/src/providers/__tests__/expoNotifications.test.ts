import { describe, expect, it, jest } from '@jest/globals';
import {
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getNotificationChannelAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';
import { expoNotifications } from '../expoNotifications';

jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 5, NONE: 2 },
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  getAllScheduledNotificationsAsync: jest.fn(),
  getNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
  SchedulableTriggerInputTypes: {
    CALENDAR: 'calendar',
    DAILY: 'daily',
    DATE: 'date',
  },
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

const once = (at: number) => ({
  at,
  body: 'Your trial ends in two days',
  id: 'trial:end',
  title: 'Stretch',
});

const allow = (ios?: object) => {
  jest.mocked(getPermissionsAsync).mockResolvedValueOnce({
    canAskAgain: true,
    granted: true,
    ios,
  } as never);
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

  it('creates the android channel once, however many reminders', async () => {
    expect.assertions(1);

    jest.replaceProperty(Platform, 'OS', 'android');
    const provider = expoNotifications();
    await provider.setDaily(reminder);
    await Promise.all([
      provider.setDaily(reminder),
      provider.setOnce(once(Date.now() + 1000)),
    ]);

    expect(setNotificationChannelAsync).toHaveBeenCalledTimes(1);
  });

  it('tries the android channel again after it failed', async () => {
    expect.assertions(2);

    jest.replaceProperty(Platform, 'OS', 'android');
    jest
      .mocked(setNotificationChannelAsync)
      .mockRejectedValueOnce(new Error('busy'));
    const provider = expoNotifications();

    await expect(provider.setDaily(reminder)).rejects.toThrow('busy');
    await expect(provider.setDaily(reminder)).resolves.toBe('granted');
  });

  it('never asks an iPhone for a channel', async () => {
    expect.assertions(1);

    jest.replaceProperty(Platform, 'OS', 'ios');
    await expoNotifications().setDaily(reminder);

    expect(setNotificationChannelAsync).not.toHaveBeenCalled();
  });

  it('creates the android channel before asking permission', async () => {
    expect.assertions(1);

    jest.replaceProperty(Platform, 'OS', 'android');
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

  it('schedules a reminder for one moment', async () => {
    expect.assertions(2);

    const at = Date.now() + 60_000;

    await expect(expoNotifications().setOnce(once(at))).resolves.toBe(
      'granted',
    );
    expect(scheduleNotificationAsync).toHaveBeenCalledWith({
      content: { body: 'Your trial ends in two days', title: 'Stretch' },
      identifier: 'trial:end',
      trigger: {
        channelId: 'reminders',
        date: at,
        type: SchedulableTriggerInputTypes.DATE,
      },
    });
  });

  it.each([
    ['in the past', () => Date.now() - 1],
    ['not a time', () => NaN],
  ])('refuses a moment that is %s without asking', async (_name, getAt) => {
    expect.assertions(3);

    await expect(expoNotifications().setOnce(once(getAt()))).rejects.toThrow(
      'Reminder trial:end is not in the future',
    );
    expect(requestPermissionsAsync).not.toHaveBeenCalled();
    expect(scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('does not schedule a dated reminder when denied', async () => {
    expect.assertions(2);

    jest
      .mocked(requestPermissionsAsync)
      .mockResolvedValueOnce({ granted: false } as never);

    await expect(
      expoNotifications().setOnce(once(Date.now() + 60_000)),
    ).resolves.toBe('denied');
    expect(scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('cancels only the reminders that share a prefix', async () => {
    expect.assertions(1);

    jest
      .mocked(getAllScheduledNotificationsAsync)
      .mockResolvedValueOnce([
        { identifier: 'trial:end' },
        { identifier: 'daily' },
        { identifier: 'trial:recap' },
        { identifier: 'my-trial:end' },
      ] as never);

    await expoNotifications().cancelAll('trial:');

    expect(
      jest.mocked(cancelScheduledNotificationAsync).mock.calls,
    ).toStrictEqual([['trial:end'], ['trial:recap']]);
  });

  it.each([
    ['granted', { canAskAgain: true, granted: true, status: 'granted' }],
    ['unasked', { canAskAgain: true, granted: false, status: 'undetermined' }],
    // Android 13 says denied before anyone has been asked.
    ['unasked', { canAskAgain: true, granted: false, status: 'denied' }],
    ['denied', { canAskAgain: false, granted: false, status: 'denied' }],
  ])('reports permission as %s for %j', async (permission, response) => {
    expect.assertions(2);

    jest.mocked(getPermissionsAsync).mockResolvedValueOnce(response as never);

    await expect(expoNotifications().getPermission()).resolves.toBe(permission);
    expect(requestPermissionsAsync).not.toHaveBeenCalled();
  });

  describe('a reminder that follows the clock', () => {
    const at = Date.now() + 60_000;
    const morning = {
      ...once(at),
      clock: { day: '2026-12-29', hour: 9, minute: 5 },
    };

    it('is given to an iPhone as a time on the clock, in no time zone', async () => {
      jest.replaceProperty(Platform, 'OS', 'ios');
      await expoNotifications().setOnce(morning);

      expect(scheduleNotificationAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          trigger: {
            day: 29,
            hour: 9,
            minute: 5,
            month: 12,
            repeats: false,
            type: SchedulableTriggerInputTypes.CALENDAR,
            year: 2026,
          },
        }),
      );
    });

    it('tells Android the time too, for the receiver that moves it', async () => {
      jest.replaceProperty(Platform, 'OS', 'android');
      await expoNotifications().setOnce(morning);

      expect(scheduleNotificationAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.objectContaining({
            data: { clock: '2026-12-29T09:05' },
          }) as object,
          trigger: expect.objectContaining({ date: at }) as object,
        }),
      );
    });
  });

  describe('someone who allows notifications but hides them', () => {
    it.each([
      { answer: 'denied', isShown: false },
      { answer: 'granted', isShown: true },
    ])('has them $answer on an iPhone', async ({ answer, isShown }) => {
      jest.replaceProperty(Platform, 'OS', 'ios');
      allow({
        allowsAlert: false,
        allowsDisplayInNotificationCenter: isShown,
        allowsDisplayOnLockScreen: false,
      });

      await expect(expoNotifications().getPermission()).resolves.toBe(answer);
    });

    it.each([
      { answer: 'denied', importance: 2 },
      { answer: 'granted', importance: 5 },
    ])('has them $answer on Android', async ({ answer, importance }) => {
      jest.replaceProperty(Platform, 'OS', 'android');
      allow();
      jest
        .mocked(getNotificationChannelAsync)
        .mockResolvedValueOnce({ importance } as never);

      await expect(expoNotifications().getPermission()).resolves.toBe(answer);
      expect(getNotificationChannelAsync).toHaveBeenCalledWith('reminders');
    });
  });
});
