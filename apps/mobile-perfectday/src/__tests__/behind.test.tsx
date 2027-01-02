import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { addDays } from '@shared/time';
import { act, screen } from '@testing-library/react-native';
// eslint-disable-next-line no-restricted-imports -- the phone's own box
import { Alert, AppState } from 'react-native';
import { signOut, tryToSync } from '@/data/account';
import { useStatus } from '@/data/status';
import { refreshReminders } from '@/reminders/reminders';
import { compareWeeks } from '@/rules/progress';
import { services } from '@/services';
import { start } from '@/start';
import { useDay } from '@/store/store';
import { openApp, press } from '@/testing/app';
import { finishOn, MONDAY, startOver } from '@/testing/time';

jest.mock('../data/client', () => ({ supabase: {} }));
jest.mock('../data/account', () => ({
  signOut: jest.fn(() => Promise.resolve('done')),
  tryToSync: jest.fn(() => Promise.resolve('done')),
}));

const get = () => useDay.getState();

describe('what runs behind the screens', () => {
  beforeEach(() => {
    useStatus.setState({ user: null });
    startOver();
  });

  it('keeps a tick for the next backup that was made during this one', () => {
    get().actions.openAccount('ann');
    get().actions.markSent(get().unsent);
    get().actions.tick('morning-water');

    const sent = get().unsent;

    get().actions.tick('morning-water');
    get().actions.markSent(sent);

    expect(Object.keys(get().unsent)).toStrictEqual([
      `ticks/${MONDAY} morning-water`,
    ]);
  });

  it('backs up again each time the app comes to the front', () => {
    const listen = jest.spyOn(AppState, 'addEventListener');

    start();

    jest.mocked(tryToSync).mockClear();
    listen.mock.calls[0][1]('background');

    expect(tryToSync).not.toHaveBeenCalled();

    listen.mock.calls[0][1]('active');

    expect(tryToSync).toHaveBeenCalledTimes(1);
  });

  it('plans reminders once someone turns one on', async () => {
    const plan = jest.spyOn(services.reminders, 'plan');

    await openApp();
    await press('Remind me at 7:30 am');

    expect(plan).toHaveBeenLastCalledWith(
      'block:',
      expect.arrayContaining([
        expect.objectContaining({
          id: `block:morning:${addDays(MONDAY, 1)}`,
        }),
      ]),
    );
  });

  it('takes today’s reminder away with the last tick', async () => {
    const plan = jest.spyOn(services.reminders, 'plan');

    get().actions.editBlock('morning', { remindAt: { hour: 9, minute: 0 } });
    await refreshReminders();
    // Nobody asks for it: a tick alone plans them again.
    get().actions.tickAll('morning');
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });

    expect(plan).toHaveBeenLastCalledWith(
      'block:',
      expect.not.arrayContaining([
        expect.objectContaining({ id: `block:morning:${MONDAY}` }),
      ]),
    );
  });

  it('never makes the phone ask by itself', async () => {
    const plan = jest.spyOn(services.reminders, 'plan').mockClear();

    jest
      .spyOn(services.reminders, 'getPermission')
      .mockResolvedValue('unasked');
    get().actions.editBlock('morning', { remindAt: { hour: 9, minute: 0 } });
    await refreshReminders();

    expect(plan).not.toHaveBeenCalled();
  });

  it('opens Today when a reminder is tapped', async () => {
    const onOpen = jest.spyOn(services.reminders, 'onOpen');

    get().actions.addLibraryBlock('night');
    await openApp();
    await press(/^You/u);
    await act(() => {
      onOpen.mock.calls[0][0](`block:night:${MONDAY}`);
    });

    // The reminder's own block, although the morning is still open too.
    expect(screen.getByText('Sunny wants a wash')).toBeOnTheScreen();
  });

  it('compares the first week with the last seven days, and no other day', () => {
    finishOn([0, 1, 7, 8, 9, 10]);

    expect(compareWeeks(get(), addDays(MONDAY, 5))).toBeUndefined();
    expect(compareWeeks(get(), addDays(MONDAY, 15))).toStrictEqual({
      first: { days: 2, steps: 2 },
      now: { days: 2, steps: 2 },
    });
  });

  it('asks before signing out, and stays when a change would be lost', async () => {
    const ask = jest.spyOn(Alert, 'alert').mockReturnValue();

    get().actions.openAccount('ann', 'ann@example.com');
    useStatus.setState({
      user: { email: 'ann@example.com', id: 'ann' },
    });
    jest.mocked(signOut).mockResolvedValue('unsent');
    await openApp();
    await press(/^You/u);
    await press('Sign out');

    expect(signOut).not.toHaveBeenCalled();

    await act(() => {
      ask.mock.calls[0][2]?.[1].onPress?.();
    });

    expect(
      screen.getByText(/Some changes aren’t in your account yet/u),
    ).toBeOnTheScreen();
  });

  it('offers to keep the days after the first block, and only now and then', async () => {
    await openApp();
    await press('I did all of them');
    await press('Finish Morning');

    expect(screen.queryByText('Keep Sunny safe')).toBeNull();

    await press('No, thanks');

    expect(screen.getByText('Keep Sunny safe')).toBeOnTheScreen();

    await press('Not now');

    expect(screen.queryByText('Keep Sunny safe')).toBeNull();
  });

  it('never offers it to someone who is signed in', async () => {
    get().actions.openAccount('ann', 'ann@example.com');
    useStatus.setState({ user: { email: 'ann@example.com', id: 'ann' } });
    await openApp();
    await press('I did all of them');
    await press('Finish Morning');
    await press('No, thanks');

    expect(screen.queryByText('Keep Sunny safe')).toBeNull();
  });
});
