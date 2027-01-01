import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { refreshAccess } from '../access';
import { setClockOffset } from '../clock';
import { refreshReminders, turnOnReminders } from '../reminders';
import { getDay } from '../rules/days';
import { services } from '../services';
import { useStretch } from '../store/store';
import { at } from '../store/testing';
import { standIn } from '../testing/purchases';

const { reminders } = services;
const phone = new Map<string, number>();

const actions = () => useStretch.getState().actions;
const getDays = () =>
  [...phone]
    .filter(([id]) => id.startsWith('day-'))
    .map(([, time]) => getDay(time))
    .sort((a, b) => a.localeCompare(b));

// Lets the work that follows a change in the store finish.
const settle = () => jest.advanceTimersByTimeAsync(0);

describe('reminders', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at('2026-12-28', 8) });
    setClockOffset(0);
    phone.clear();
    actions().removeAll();
    standIn.set('free');
    jest.spyOn(reminders, 'getPermission').mockResolvedValue('granted');
    jest.spyOn(reminders, 'plan').mockImplementation((prefix, planned) => {
      for (const id of phone.keys()) {
        if (id.startsWith(prefix)) {
          phone.delete(id);
        }
      }

      for (const { at: time, id } of planned) {
        phone.set(id, time);
      }

      return Promise.resolve('granted');
    });
    jest.spyOn(reminders, 'setOnce').mockResolvedValue('granted');
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('plans nothing before a time is chosen', async () => {
    await refreshReminders();

    expect(phone.size).toBe(0);
  });

  it.each(['denied', 'unasked'] as const)(
    'leaves none behind after everything is deleted while %s',
    async (permission) => {
      actions().setReminder({ hour: 9, minute: 0 });
      await refreshReminders();
      jest.mocked(reminders.getPermission).mockResolvedValue(permission);
      actions().removeAll();
      await refreshReminders();

      expect(phone.size).toBe(0);
    },
  );

  it('keeps what is still wanted while notifications are off', async () => {
    actions().setReminder({ hour: 9, minute: 0 });
    await refreshReminders();
    jest.mocked(reminders.getPermission).mockResolvedValue('denied');
    await refreshReminders();

    expect(getDays()).toHaveLength(14);
  });

  it('plans 14 days once a time is chosen', async () => {
    actions().setReminder({ hour: 9, minute: 0 });
    await refreshReminders();

    expect(getDays()).toHaveLength(14);
    expect(getDays()[0]).toBe('2026-12-28');
  });

  it('never makes the phone ask by itself', async () => {
    jest.mocked(reminders.getPermission).mockResolvedValue('unasked');
    actions().setReminder({ hour: 9, minute: 0 });
    await refreshReminders();

    expect(reminders.setOnce).not.toHaveBeenCalled();
    expect(phone.size).toBe(0);
  });

  it('asks once when the person turns reminders on, and stops at a no', async () => {
    jest.mocked(reminders.getPermission).mockResolvedValue('unasked');
    jest.mocked(reminders.setOnce).mockResolvedValue('denied');
    actions().setReminder({ hour: 9, minute: 0 });

    await expect(turnOnReminders()).resolves.toBe('denied');
    expect(reminders.setOnce).toHaveBeenCalledTimes(1);
  });

  it('plans every day after a yes', async () => {
    jest.mocked(reminders.getPermission).mockResolvedValue('unasked');
    actions().setReminder({ hour: 9, minute: 0 });

    await expect(turnOnReminders()).resolves.toBe('granted');
    expect(getDays()).toHaveLength(14);
  });

  it('drops today’s as soon as something is finished', async () => {
    actions().setReminder({ hour: 9, minute: 0 });
    await refreshReminders();
    actions().finish(actions().openToday(false).id, { longer: 4 });
    await settle();

    expect(getDays()[0]).toBe('2026-12-29');
    expect(getDays()).toHaveLength(14);
  });

  it('removes them all when reminders are turned off', async () => {
    actions().setReminder({ hour: 9, minute: 0 });
    await refreshReminders();
    actions().setReminder(undefined);
    await settle();

    expect(phone.size).toBe(0);
  });

  it('plans the trial reminder when a trial starts, and drops it when it is cancelled', async () => {
    await refreshReminders();
    standIn.set('trial');
    await refreshAccess();
    await settle();

    expect(phone.keys().toArray()).toStrictEqual(['trial']);

    standIn.set('cancelled');
    await refreshAccess();
    await settle();

    expect(phone.size).toBe(0);
  });

  it('ends with the newest plan when two run at once', async () => {
    actions().setReminder({ hour: 9, minute: 0 });

    const first = refreshReminders();

    actions().setReminder({ hour: 20, minute: 0 });
    await Promise.all([first, refreshReminders()]);

    expect(
      phone
        .values()
        .map((time) => new Date(time).getHours())
        .toArray(),
    ).toStrictEqual(Array.from({ length: 14 }, () => 20));
  });

  it('never brings a second one on a day, when the time is moved later', async () => {
    actions().setReminder({ hour: 9, minute: 0 });
    await refreshReminders();
    jest.setSystemTime(at('2026-12-28', 10));
    actions().setReminder({ hour: 12, minute: 0 });
    await settle();

    expect(getDays()[0]).toBe('2026-12-29');

    // It stays so after another change, and after turning it off and on.
    actions().setReminder(undefined);
    await settle();
    actions().setReminder({ hour: 20, minute: 0 });
    await settle();

    expect(getDays()[0]).toBe('2026-12-29');

    jest.setSystemTime(at('2026-12-29', 8));
    await refreshReminders();

    expect(getDays()[0]).toBe('2026-12-29');
  });

  it('still comes today when the time is moved before it came', async () => {
    actions().setReminder({ hour: 9, minute: 0 });
    await refreshReminders();
    actions().setReminder({ hour: 19, minute: 0 });
    await settle();

    expect(getDays()[0]).toBe('2026-12-28');
  });

  it('counts nothing as come that this phone was not allowed to show', async () => {
    jest.mocked(reminders.getPermission).mockResolvedValue('unasked');
    actions().setReminder({ hour: 9, minute: 0 });
    await refreshReminders();
    jest.setSystemTime(at('2026-12-28', 10));
    jest.mocked(reminders.getPermission).mockResolvedValue('granted');
    actions().setReminder({ hour: 12, minute: 0 });
    await settle();

    expect(getDays()[0]).toBe('2026-12-28');
  });

  it('gives the phone the time on the clock, not only the moment', async () => {
    actions().setReminder({ hour: 9, minute: 30 });
    await refreshReminders();

    expect(reminders.plan).toHaveBeenCalledWith(
      'day-',
      expect.arrayContaining([
        expect.objectContaining({
          clock: { day: '2026-12-28', hour: 9, minute: 30 },
          id: 'day-2026-12-28',
        }),
      ]),
    );
  });

  it('plans once for many changes at the same time', async () => {
    await refreshReminders();
    jest.mocked(reminders.plan).mockClear();

    for (let hour = 8; hour < 20; hour += 1) {
      actions().setReminder({ hour, minute: 0 });
    }

    await refreshReminders();

    // One that runs already, and one for everything after it, each in two parts.
    expect(jest.mocked(reminders.plan).mock.calls.length).toBeLessThan(5);
    expect(new Date(Number(phone.get('day-2026-12-28'))).getHours()).toBe(19);
  });

  it('reports a failing phone and goes on', async () => {
    const error = new Error('No room');
    const capture = jest.spyOn(services.errors, 'capture');

    jest.mocked(reminders.plan).mockRejectedValue(error);
    actions().setReminder({ hour: 9, minute: 0 });

    await expect(turnOnReminders()).resolves.toBe('failed');
    expect(capture).toHaveBeenCalledWith(error);

    jest.mocked(reminders.plan).mockResolvedValue('granted');

    await expect(turnOnReminders()).resolves.toBe('granted');
  });
});
