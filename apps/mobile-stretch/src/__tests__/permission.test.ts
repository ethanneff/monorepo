import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { usePermission } from '../permission';
import { services } from '../services';

const { reminders } = services;
const fronts = new Set<(state: AppStateStatus) => void>();

const comeBack = async () => {
  await act(async () => {
    for (const listener of fronts) {
      listener('active');
    }

    await Promise.resolve();
  });
};

describe('usePermission', () => {
  beforeEach(() => {
    fronts.clear();
    jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_type, listener) => {
        fronts.add(listener);

        return { remove: () => fronts.delete(listener) };
      });
  });

  it('notices a change made in the phone’s settings', async () => {
    const ask = jest.spyOn(reminders, 'getPermission');

    ask.mockResolvedValueOnce('denied');
    const { result } = await renderHook(usePermission);

    expect(result.current.permission).toBe('denied');

    ask.mockResolvedValueOnce('granted');
    await comeBack();

    expect(result.current.permission).toBe('granted');
  });

  it('says how it went after the phone asked', async () => {
    jest.spyOn(reminders, 'getPermission').mockResolvedValue('unasked');
    const { result } = await renderHook(usePermission);
    jest.mocked(reminders.getPermission).mockResolvedValue('denied');

    const answer = await act(() => result.current.turnOn());

    expect(answer).toBe('denied');
    expect(result.current.permission).toBe('denied');
  });

  it('stays allowed when the phone did not take the plan, and counts the tries', async () => {
    jest.spyOn(services.errors, 'capture').mockReturnValue();
    jest.spyOn(reminders, 'getPermission').mockResolvedValue('granted');
    const { result } = await renderHook(usePermission);
    jest
      .spyOn(reminders, 'plan')
      .mockRejectedValue(new Error('The phone failed'));

    const answer = await act(() => result.current.turnOn());

    expect(answer).toBe('failed');
    expect(result.current).toMatchObject({ permission: 'granted', tries: 1 });

    await act(() => result.current.turnOn());

    expect(result.current.tries).toBe(2);

    jest.mocked(reminders.plan).mockResolvedValue('granted');
    await act(() => result.current.turnOn());

    expect(result.current.tries).toBe(0);
  });

  it('stops listening when the page closes', async () => {
    const { unmount } = await renderHook(usePermission);

    expect(fronts.size).toBe(1);

    await unmount();

    expect(fronts.size).toBe(0);
  });
});
