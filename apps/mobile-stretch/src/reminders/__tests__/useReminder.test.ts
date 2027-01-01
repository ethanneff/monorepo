import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { refreshReminders } from '@/reminders';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { useReminder } from '../useReminder';
import { useReminderMissing } from '../useReminderMissing';

const { reminders } = services;
const evening = { hour: 19, minute: 0 };

const open = async (permission: 'denied' | 'granted' | 'unasked') => {
  jest.spyOn(reminders, 'getPermission').mockResolvedValue(permission);

  const { result } = await renderHook(useReminder);

  return result;
};

const getWanted = () => useStretch.getState().reminder;

describe('useReminder', () => {
  beforeEach(async () => {
    jest.restoreAllMocks();
    useStretch.getState().actions.removeAll();
    await refreshReminders();
  });

  // The time comes along with the days, and the phone was never asked.
  it('is not on after signing in on a new phone, until that one allows it', async () => {
    useStretch.getState().actions.setReminder(evening);

    const result = await open('unasked');

    expect(result.current).toMatchObject({ status: 'unasked', time: evening });

    jest.mocked(reminders.getPermission).mockResolvedValue('granted');
    await act(() => result.current.toggle());

    expect(result.current.status).toBe('on');
    expect(getWanted()).toStrictEqual(evening);
  });

  it('is not on after the first no on Android, which can be asked again', async () => {
    const result = await open('unasked');

    jest.spyOn(reminders, 'setOnce').mockResolvedValue('denied');
    await act(() => result.current.toggle());

    expect(result.current.status).toBe('unasked');
  });

  it('says when only the phone’s settings can help', async () => {
    useStretch.getState().actions.setReminder(evening);

    const result = await open('denied');

    expect(result.current.status).toBe('blocked');
  });

  it('stays failed when the phone does not take the plan, also after another try', async () => {
    const result = await open('granted');

    jest.spyOn(services.errors, 'capture').mockReturnValue();
    jest.spyOn(reminders, 'plan').mockRejectedValue(new Error('No room'));
    await act(() => result.current.toggle());

    expect(result.current).toMatchObject({ status: 'failed', tries: 1 });

    await act(() => result.current.retry());

    expect(result.current).toMatchObject({ status: 'failed', tries: 2 });

    jest.mocked(reminders.plan).mockResolvedValue('granted');
    await act(() => result.current.retry());

    expect(result.current.status).toBe('on');
  });

  it('can be turned off after the phone did not take it', async () => {
    const result = await open('granted');

    jest.spyOn(services.errors, 'capture').mockReturnValue();
    jest.spyOn(reminders, 'plan').mockRejectedValue(new Error('No room'));
    await act(() => result.current.toggle());
    await act(() => result.current.toggle());

    expect(result.current.status).toBe('off');
  });

  it('is missing only while it is wanted and the phone did not take it', async () => {
    const { result } = await renderHook(useReminderMissing);

    jest.spyOn(services.errors, 'capture').mockReturnValue();
    jest.spyOn(reminders, 'plan').mockRejectedValue(new Error('No room'));
    await act(refreshReminders);

    expect(result.current).toBe(false);

    await act(async () => {
      useStretch.getState().actions.setReminder(evening);
      await refreshReminders();
    });

    expect(result.current).toBe(true);
  });

  it('turns off and on, and keeps the time meanwhile', async () => {
    useStretch.getState().actions.setReminder(evening);

    const result = await open('granted');

    await act(() => result.current.toggle());

    expect(getWanted()).toBeUndefined();
    expect(result.current).toMatchObject({ status: 'off', time: evening });

    await act(() => {
      result.current.setTime({ hour: 8, minute: 0 });
    });
    await act(() => result.current.toggle());

    expect(getWanted()).toStrictEqual({ hour: 8, minute: 0 });
  });
});
