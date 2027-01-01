import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  addNotificationResponseReceivedListener,
  clearLastNotificationResponse,
  getLastNotificationResponse,
  type NotificationResponse,
} from 'expo-notifications';
import { expoNotifications } from '../expoNotifications';

jest.mock('expo-notifications', () => ({
  addNotificationResponseReceivedListener: jest.fn(),
  clearLastNotificationResponse: jest.fn(),
  DEFAULT_ACTION_IDENTIFIER: 'default',
  getLastNotificationResponse: jest.fn(),
}));

/** The phone: it keeps the latest tap, and tells whoever listens. */
const phone = {
  getLast: () => phone.last,
  last: null as NotificationResponse | null,
  listeners: new Set<(response: NotificationResponse) => void>(),
  tap: (response: NotificationResponse) => {
    phone.last = response;
    phone.tell(response);
  },
  tell: (response: NotificationResponse) => {
    for (const listener of phone.listeners) listener(response);
  },
};

const makeTap = ({
  action = 'default',
  date = 1,
  id = 'day-1',
  type = 'date',
} = {}) =>
  ({
    actionIdentifier: action,
    notification: { date, request: { identifier: id, trigger: { type } } },
  }) as never;

describe('expoNotifications taps', () => {
  beforeEach(() => {
    phone.last = null;
    phone.listeners.clear();
    jest
      .mocked(addNotificationResponseReceivedListener)
      .mockImplementation((listener) => {
        phone.listeners.add(listener);
        return {
          remove: () => {
            phone.listeners.delete(listener);
          },
        };
      });
    jest.mocked(getLastNotificationResponse).mockImplementation(phone.getLast);
    jest.mocked(clearLastNotificationResponse).mockImplementation(() => {
      phone.last = null;
    });
  });

  it('reports a tap while the app is open', () => {
    expect.assertions(1);

    const listener = jest.fn();
    expoNotifications().onOpen(listener);

    phone.tap(makeTap({ id: 'trial' }));

    expect(listener.mock.calls).toStrictEqual([['trial']]);
  });

  it('reports the tap that started the app once, even when told again', () => {
    expect.assertions(1);

    const listener = jest.fn();
    const tap = makeTap();
    phone.last = tap;

    expoNotifications().onOpen(listener);
    phone.tell(tap);

    expect(listener.mock.calls).toStrictEqual([['day-1']]);
  });

  it('does not repeat a tap to someone who listens later', () => {
    expect.assertions(2);

    const listener = jest.fn();
    const later = jest.fn();
    const reminders = expoNotifications();

    const stop = reminders.onOpen(listener);
    phone.tap(makeTap());
    stop();
    reminders.onOpen(later);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(later).not.toHaveBeenCalled();
  });

  it('reports each day of a daily reminder', () => {
    expect.assertions(1);

    const listener = jest.fn();
    expoNotifications().onOpen(listener);

    phone.tap(makeTap({ date: 1, id: 'daily' }));
    phone.tap(makeTap({ date: 2, id: 'daily' }));

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('tells everyone who listens, until they stop', () => {
    expect.assertions(3);

    const first = jest.fn();
    const second = jest.fn();
    const reminders = expoNotifications();
    const stopFirst = reminders.onOpen(first);
    const stopSecond = reminders.onOpen(second);

    phone.tap(makeTap({ date: 1 }));
    stopFirst();
    phone.tap(makeTap({ date: 2 }));
    stopSecond();

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(2);
    expect(phone.listeners.size).toBe(0);
  });

  it.each([
    ['a push', makeTap({ type: 'push' })],
    ['a dismissal', makeTap({ action: 'dismiss' })],
  ])('ignores %s', (_name, response) => {
    expect.assertions(1);

    const listener = jest.fn();
    expoNotifications().onOpen(listener);

    phone.tap(response);

    expect(listener).not.toHaveBeenCalled();
  });
});
