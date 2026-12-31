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
import { getChallenge } from '../../challenges/library';
import { syncNow } from '../../data/sync';
import { refreshReminders } from '../../reminders';
import { makeEntry } from '../../rules/testing';
import { selectDone } from '../../store/selectors';
import { useStretch } from '../../store/store';
import { at } from '../../store/testing';
import { runScenario } from '../../testing/scenarios';
import { getStyles, setTextSize } from '../../ui/testing';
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
  usePlanFailed: () => false,
}));

const NOW = at('2026-12-28', 9);
const reduced = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled');

/** Puts a challenge with an easier version in today's place. */
const showEasy = async () => {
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

  return id;
};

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
      await fireEvent.press(screen.getByRole('radio', { name: /^4 of 5/u }));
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
      await fireEvent.press(screen.getByRole('radio', { name: /^4 of 5/u }));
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

      await showEasy();
      await press('Show an easier version');

      expect(
        screen.getByLabelText(/^Announce a friend’s full name/u),
      ).toBeTruthy();

      await press('Show the original version');

      expect(screen.getByLabelText(/^Write a friend’s name/u)).toBeTruthy();
    });

    it('keeps the easier version all the way to the memory', async () => {
      await openApp('day14');

      const id = await showEasy();

      await press('Show an easier version');
      await press('Done it');

      expect(screen.getByText(/^Announce a friend’s full name/u)).toBeTruthy();

      await press('Save this day');

      expect(useStretch.getState().entries[id].easier).toBe(true);
      expect(
        screen.getByRole('button', { name: /Announce a friend’s full name/u }),
      ).toBeTruthy();
    });

    it('shows the easier version first to someone who finds the other one hard', async () => {
      await openApp('day14');
      await act(() => {
        const { actions, choices } = useStretch.getState();

        actions.setChoices({ ...choices, hard: ['seeing'] });
      });
      await showEasy();

      expect(
        screen.getByLabelText(/^Announce a friend’s full name/u),
      ).toBeTruthy();

      await press('Show the original version');

      expect(screen.getByLabelText(/^Write a friend’s name/u)).toBeTruthy();
    });
  });

  it('finds a challenge with signs that mean something in a pattern', () => {
    const entry = makeEntry('2026-12-28', { challengeId: 'creative-065' });

    expect(getChallenge(entry.challengeId)?.text).toMatch(getSpoken(entry));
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
