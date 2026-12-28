import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { getChallenge } from '../../challenges/library';
import { selectDone } from '../../store/selectors';
import { useStretch } from '../../store/store';
import { at } from '../../store/testing';
import { type ScenarioName } from '../../testing/types';
import { setTextSize } from '../../ui/testing';
import { getTodayEntry, openApp, press, settle } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const NOW = at('2026-12-28', 9);

const finishToday = async (store: 'free' | 'plus') => {
  await openApp('day14', { store });
  await act(() => {
    useStretch.getState().actions.finish(getTodayEntry().id, { longer: 4 });
  });
  await settle();
};

describe('what else today shows', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
    setTextSize(1);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  describe('special days', () => {
    it.each<[ScenarioName, string]>([
      ['day1', 'Your first day'],
      ['day2', 'Day one is saved'],
      ['day7', 'One week in'],
      ['day14', 'Two weeks in'],
      ['day30', 'One month in'],
      ['missedWeek', 'Welcome back'],
    ])('greets %s with %s', async (name, title) => {
      await openApp(name);

      expect(screen.getByRole('header', { name: title })).toBeTruthy();
    });

    it('explains the week to someone new', async () => {
      await openApp('day1');

      expect(
        screen.getByText(/Two rest days a week are fine\.$/v),
      ).toBeTruthy();
    });

    it('keeps the total after a missed week', async () => {
      await openApp('missedWeek');

      const { size } = new Set(
        selectDone(useStretch.getState()).map(({ day }) => day),
      );

      expect(
        screen.getByText(`All ${size} days you saved are still here.`),
      ).toBeTruthy();
      expect(
        screen.getByRole('header', { name: 'Where you left off' }),
      ).toBeTruthy();
    });
  });

  it('asks once why Stretch+ ended', async () => {
    await openApp('day14', { store: 'expired' });

    expect(screen.queryByRole('button', { name: 'Done it' })).toBeNull();
  });

  it('invites to a recap that is due', async () => {
    await openApp('day7');
    await press(/^Your week is ready/v);

    expect(screen.queryByRole('button', { name: 'Done it' })).toBeNull();
  });

  describe('after today is done', () => {
    it('says what comes tomorrow', async () => {
      await finishToday('free');

      const { children } = screen.getByText(/^Tomorrow: something/v).props;

      await screen.unmount();
      jest.setSystemTime(at('2026-12-29'));

      const next = useStretch.getState().actions.openToday(false);

      expect(children).toBe(
        `Tomorrow: something ${getChallenge(next.challengeId)?.category}`,
      );
    });

    it('shows a free person one row about Stretch+, and the free journey', async () => {
      await finishToday('free');

      expect(
        screen.getAllByRole('button', { name: /part of Stretch\+/v }),
      ).toHaveLength(1);
      expect(
        screen.getByRole('button', {
          name: 'Journeys, Try the first three days of one',
        }),
      ).toBeTruthy();
    });

    it('links to extras and journeys with Stretch+', async () => {
      await finishToday('plus');

      expect(screen.getByRole('button', { name: /^Journeys/v })).toBeTruthy();
      expect(
        screen.getByRole('button', { name: /^Extra challenges/v }),
      ).toBeTruthy();
      expect(
        screen.queryByRole('button', { name: /part of Stretch\+/v }),
      ).toBeNull();
    });
  });
});
