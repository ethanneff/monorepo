import { describe, expect, it, jest } from '@jest/globals';
import {
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getNotificationChannelAsync,
  getPermissionsAsync,
  scheduleNotificationAsync,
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
  SchedulableTriggerInputTypes: { DATE: 'date' },
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('daily')),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
}));

const allow = (ios?: object) => {
  jest.mocked(getPermissionsAsync).mockResolvedValueOnce({
    canAskAgain: true,
    granted: true,
    ios,
  } as never);
};

const morning = (day: number, title = 'Morning') => ({
  at: Date.UTC(2030, 0, day, 9),
  body: 'One new thing',
  clock: { day: `2030-01-0${day}`, hour: 9, minute: 0 },
  id: `day-${day}`,
  title,
});

/** What the phone answers about a reminder it holds. */
const held = (day: ReturnType<typeof morning>, value = day.at) => ({
  content: {
    body: day.body,
    data: { clock: `${day.clock.day}T09:00` },
    title: day.title,
  },
  identifier: day.id,
  trigger: { type: 'date', value },
});

/** Plans these on a phone that holds the old ones, and says what it does. */
const planOn = async (
  old: ReturnType<typeof held>[],
  reminders: ReturnType<typeof morning>[],
) => {
  const steps: string[] = [];
  jest
    .mocked(getAllScheduledNotificationsAsync)
    .mockResolvedValueOnce(old as never);
  jest
    .mocked(scheduleNotificationAsync)
    .mockImplementation(({ identifier = '' }) => {
      steps.push(`set ${identifier}`);
      return Promise.resolve(identifier);
    });
  jest
    .mocked(cancelScheduledNotificationAsync)
    .mockImplementation((identifier) => {
      steps.push(`cancel ${identifier}`);
      return Promise.resolve();
    });
  await expoNotifications().plan('day-', reminders);
  return steps;
};

describe('reminders on the phone', () => {
  describe('a reminder that follows the clock', () => {
    const at = Date.now() + 60_000;
    const followed = {
      at,
      body: 'One new thing',
      clock: { day: '2026-12-29', hour: 9, minute: 5 },
      id: 'day',
      title: 'Oddquest',
    };

    it('is given to an iPhone as a time on the clock, in no time zone', async () => {
      jest.replaceProperty(Platform, 'OS', 'ios');
      const setOnClock = jest.fn<(reminder: object) => Promise<void>>();

      await expoNotifications({ setOnClock }).setOnce(followed);

      expect(setOnClock).toHaveBeenCalledWith({
        body: 'One new thing',
        data: { clock: '2026-12-29T09:05' },
        day: 29,
        hour: 9,
        id: 'day',
        minute: 5,
        month: 12,
        title: 'Oddquest',
        year: 2026,
      });
      expect(scheduleNotificationAsync).not.toHaveBeenCalled();
    });

    it('tells Android the time too, for the receiver that moves it', async () => {
      jest.replaceProperty(Platform, 'OS', 'android');
      await expoNotifications().setOnce(followed);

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

  describe('a plan', () => {
    it('leaves what is planned already alone', async () => {
      jest.replaceProperty(Platform, 'OS', 'android');

      await expect(
        planOn([held(morning(1)), held(morning(2))], [morning(1), morning(2)]),
      ).resolves.toStrictEqual([]);
    });

    // Android can close the app at any moment, and no reminder may be missing.
    it('sets the new ones before it cancels any', async () => {
      await expect(
        planOn([held(morning(1)), held(morning(2))], [morning(2), morning(3)]),
      ).resolves.toStrictEqual(['set day-3', 'cancel day-1']);
    });

    it('sets one again when its words or its moment changed', async () => {
      await expect(
        planOn(
          [held(morning(1)), held(morning(2), 5)],
          [morning(1, 'Other words'), morning(2)],
        ),
      ).resolves.toStrictEqual(['set day-1', 'set day-2']);
    });

    it('never touches reminders of another kind', async () => {
      await expect(
        planOn([{ ...held(morning(1)), identifier: 'trial' }], []),
      ).resolves.toStrictEqual([]);
    });
  });
});
