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

  it('keeps offering it when the reminders could not be planned', async () => {
    jest.spyOn(services.errors, 'capture').mockReturnValue();
    jest.spyOn(reminders, 'getPermission').mockResolvedValue('granted');
    const { result } = await renderHook(usePermission);
    jest
      .spyOn(reminders, 'cancelAll')
      .mockRejectedValueOnce(new Error('The phone failed'));

    const answer = await act(() => result.current.turnOn());

    expect(answer).toBe('failed');
    expect(result.current.permission).toBe('unasked');
  });

  it('stops listening when the page closes', async () => {
    const { unmount } = await renderHook(usePermission);

    expect(fronts.size).toBe(1);

    await unmount();

    expect(fronts.size).toBe(0);
  });
});
