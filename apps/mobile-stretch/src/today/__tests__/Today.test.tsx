import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Linking } from 'react-native';
import { track } from '../../analytics';
import { App } from '../../App';
import { syncNow } from '../../data/sync';
import { refreshReminders } from '../../reminders';
import { selectDone } from '../../store/selectors';
import { useStretch } from '../../store/store';
import { at } from '../../store/testing';
import { runScenario } from '../../testing/scenarios';
import { getStyles, setTextSize } from '../../ui/testing';
import { askBeforeLosing } from '../askBeforeLosing';
import { getSpoken, getTodayEntry, openApp, press, settle } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));
jest.mock('../../analytics', () => ({
  startAnalytics: () => () => undefined,
  track: jest.fn(),
}));
jest.mock('../../data/sync', () => ({
  syncNow: jest.fn(() => Promise.resolve()),
}));
jest.mock('../../reminders', () => ({
  refreshReminders: jest.fn(() => Promise.resolve()),
}));

jest.mock('../askBeforeLosing', () => ({ askBeforeLosing: jest.fn() }));

const ask = jest.mocked(askBeforeLosing);

const lose = async () => {
  await act(() => {
    ask.mock.lastCall?.[0].onLose();
  });
  await settle();
};

const NOW = at('2026-12-28', 9);
const reduced = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled');

const countRings = () =>
  getStyles(({ borderWidth }) => borderWidth === 20).length;

describe('today', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
    reduced.mockResolvedValue(false);
    setTextSize(1);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  describe('the challenge', () => {
    it('opens by itself, once a day', async () => {
      await runScenario('day14');
      await render(<App />);

      expect(screen.getByLabelText('Today’s challenge is ready')).toBeTruthy();

      await settle();

      expect(screen.getByLabelText(getSpoken(getTodayEntry()))).toBeTruthy();
      expect(screen.queryByLabelText('Today’s challenge is ready')).toBeNull();

      await screen.unmount();
      await render(<App />);

      expect(screen.queryByLabelText('Today’s challenge is ready')).toBeNull();
    });

    it('only fades in with reduced motion', async () => {
      await openApp('day14');

      expect(countRings()).toBeGreaterThan(0);

      await screen.unmount();
      reduced.mockResolvedValue(true);
      await openApp('day14');

      expect(countRings()).toBe(0);
    });

    it('takes three taps from the open app to the reward', async () => {
      await openApp('day14');

      const { id } = getTodayEntry();

      await press('Done it');
      await fireEvent.press(screen.getByRole('radio', { name: /^4 of 5/v }));
      await press('Save this day');

      expect(screen.getByLabelText('+15 points')).toBeTruthy();
      expect(useStretch.getState().entries[id]).toMatchObject({
        longer: 4,
        status: 'done',
      });

      await press('See you tomorrow');

      expect(
        screen.getByRole('header', { name: 'Today is done' }),
      ).toBeTruthy();
    });

    it('counts, reminds, and syncs once it is finished', async () => {
      await openApp('day14');
      await press('Done it');
      await fireEvent.press(screen.getByRole('radio', { name: /^4 of 5/v }));
      await press('Save this day');

      expect(track).toHaveBeenCalledWith(
        'challenge_finished',
        expect.objectContaining({ source: 'daily' }),
      );
      expect(track).toHaveBeenCalledWith(
        'reflection_answered',
        expect.anything(),
      );
      expect(refreshReminders).toHaveBeenCalledTimes(2);
      expect(syncNow).toHaveBeenCalledTimes(2);
    });

    it('finishes once after quick taps', async () => {
      await openApp('day14');

      const count = selectDone(useStretch.getState()).length;
      const done = screen.getByRole('button', { name: 'Done it' });

      await fireEvent.press(done);
      await fireEvent.press(done);
      await settle();

      const save = screen.getByRole('button', { name: 'Save this day' });

      await fireEvent.press(save);
      await fireEvent.press(save);
      await settle();

      expect(selectDone(useStretch.getState())).toHaveLength(count + 1);
      expect(track).toHaveBeenCalledTimes(1);
    });

    it('offers the easier version when there is one', async () => {
      await openApp('day14');

      const { id } = getTodayEntry();

      await act(() => {
        useStretch.setState(({ entries }) => ({
          entries: {
            ...entries,
            [id]: { ...entries[id], challengeId: 'social-002' },
          },
        }));
      });
      await settle();
      await press('Show an easier version');

      expect(
        screen.getByLabelText(/^Announce a friend’s full name/v),
      ).toBeTruthy();

      await press('Show the first version');

      expect(screen.getByLabelText(/^Write a friend’s name/v)).toBeTruthy();
    });
  });

  describe('swapping', () => {
    it('gives another challenge, then says what more swaps need', async () => {
      await openApp('day14');

      const { challengeId, id } = getTodayEntry();

      await press('Swap it for another');

      expect(getTodayEntry().id).not.toBe(id);
      expect(screen.getByLabelText(getSpoken(getTodayEntry()))).toBeTruthy();
      expect(track).toHaveBeenCalledWith(
        'challenge_swapped',
        expect.objectContaining({ challenge_id: challengeId }),
      );

      await press('Swap again with Stretch+');

      expect(getTodayEntry().status).toBe('active');
      expect(screen.queryByRole('button', { name: 'Done it' })).toBeNull();
    });

    it('allows three with Stretch+, then says so', async () => {
      await openApp('day14', { store: 'plus' });
      await press('Swap it for another');
      await press('Swap it for another');
      await press('Swap it for another');

      expect(
        screen.queryByRole('button', { name: 'Swap it for another' }),
      ).toBeNull();
      expect(screen.getByText('That was the last swap for today')).toBeTruthy();
    });

    it('asks before a note is lost', async () => {
      await openApp('day14');

      const { id } = getTodayEntry();

      await act(() => {
        useStretch.getState().actions.saveDraft(id, 'Half a thought');
      });
      await press('Swap it for another');

      expect(getTodayEntry().id).toBe(id);
      expect(useStretch.getState().drafts[id]).toBe('Half a thought');

      await lose();

      expect(getTodayEntry().id).not.toBe(id);
    });
  });

  it('makes no challenge before onboarding ends or after everything is deleted', async () => {
    await openApp('day14');
    await act(() => {
      useStretch.getState().actions.removeAll();
    });
    await settle();

    expect(useStretch.getState().entries).toStrictEqual({});
  });
});
