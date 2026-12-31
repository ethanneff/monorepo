import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { App } from '../../App';
import { getChallenge } from '../../challenges/library';
import { usePlanFailed } from '../../reminders';
import { services } from '../../services';
import { selectDone } from '../../store/selectors';
import { useStretch } from '../../store/store';
import { at } from '../../store/testing';
import { runScenario } from '../../testing/scenarios';
import { type ScenarioName } from '../../testing/types';
import { LARGEST_TEXT, setTextSize } from '../../ui/testing';
import { forgetUpdate } from '../../update/update';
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

const queryWays = () =>
  screen.queryAllByRole('button', {
    name: /^(?:Extra challenges|Journeys)/u,
  });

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
      ['day1', 'Your first day is saved'],
      ['day2', 'Day one is saved'],
      ['day7', 'One week in'],
      ['day14', 'Two weeks in'],
      ['day30', 'One month in'],
      ['missedWeek', 'Welcome back'],
    ])('greets %s with %s', async (name, title) => {
      await openApp(name);

      expect(screen.getByRole('header', { name: title })).toBeTruthy();
    });

    it.each<[ScenarioName, string]>([
      ['day7', 'Further down is the day that felt longest so far.'],
      [
        'day30',
        'Further down is your whole month, each day as long as it felt.',
      ],
    ])('says on %s where the day or the month is', async (name, line) => {
      await openApp(name);

      expect(screen.getByText(line)).toBeTruthy();
    });

    it.each<[ScenarioName, string]>([
      ['day1', 'Your first day is saved'],
      ['day2', 'Day one is saved'],
      ['day7', 'One week in'],
      ['day14', 'Two weeks in'],
      ['day30', 'One month in'],
      ['missedWeek', 'Welcome back'],
    ])('names a journey that starts on %s', async (name, title) => {
      await openApp(name, { store: 'plus' });
      await act(() => {
        useStretch.getState().actions.startJourney('courage', true);
      });
      await settle();

      expect(screen.getByRole('header', { name: title })).toBeTruthy();
      expect(
        screen.getByRole('button', { name: 'Day 1 of 30 Days of Courage' }),
      ).toBeTruthy();
      expect(screen.queryByText(/as you picked|picked (?:for|to)/u)).toBeNull();
    });

    it('leaves out its own second line before the journey at large text', async () => {
      setTextSize(LARGEST_TEXT);
      await openApp('day7', { store: 'plus' });
      await act(() => {
        useStretch.getState().actions.startJourney('courage', true);
      });
      await settle();

      expect(
        screen.getByRole('button', { name: 'Day 1 of 30 Days of Courage' }),
      ).toBeTruthy();
      expect(screen.queryByText(/^Further down/u)).toBeNull();
    });

    it('offers one more on the first day, and says the first one counts', async () => {
      await openApp('day1');

      expect(screen.getByText(/^What you just did counts\./u)).toBeTruthy();
    });

    it('reads out how long each day of the month felt', async () => {
      await openApp('day30');

      const weeks = screen
        .getAllByLabelText(/^Week of /u)
        .map(({ props }) => String(props.accessibilityLabel));

      expect(weeks).toHaveLength(6);
      expect(
        screen.getByText('25 days saved since Sunday, November 29'),
      ).toBeTruthy();
      expect(weeks.join(' ')).toMatch(/ felt (?:a bit|much) longer\./u);
    });

    it('explains the week to someone new', async () => {
      await openApp('day1');

      expect(
        screen.getByText(/Two rest days a week are fine\.$/u),
      ).toBeTruthy();
    });

    it('keeps the total after a missed week', async () => {
      await openApp('missedWeek');

      const { size } = new Set(
        selectDone(useStretch.getState()).map(({ day }) => day),
      );

      expect(
        screen.getByText(
          `All ${size} days you saved are still here, and today can be the next one.`,
        ),
      ).toBeTruthy();
      expect(
        screen.getByRole('header', { name: 'Where you left off' }),
      ).toBeTruthy();
    });
  });

  it('asks once why Oddquest+ ended', async () => {
    await openApp('day14', { store: 'expired' });

    expect(screen.queryByRole('button', { name: 'Done it' })).toBeNull();
  });

  it('invites to a recap that is due', async () => {
    await openApp('day7');
    await press(/^Your week is ready/u);

    expect(screen.queryByRole('button', { name: 'Done it' })).toBeNull();
  });

  describe('a reminder that the phone did not take', () => {
    const ROW = /^Your daily reminder isn’t set/u;

    beforeEach(() => {
      jest.spyOn(services.errors, 'capture').mockReturnValue();
      jest
        .spyOn(services.reminders, 'getPermission')
        .mockResolvedValue('granted');
      jest
        .spyOn(services.reminders, 'plan')
        .mockRejectedValue(new Error('Not authorized'));
    });

    afterEach(() => {
      jest.restoreAllMocks();
      usePlanFailed.setState(false, true);
      forgetUpdate();
    });

    it('is said on Today, and leads to the reminder', async () => {
      await openApp('day14');
      await press(ROW);

      expect(
        screen.getByRole('header', { name: 'Daily reminder' }),
      ).toBeTruthy();
    });

    it('waits while a recap is there', async () => {
      await openApp('day7');

      expect(
        screen.getByRole('button', { name: /^Your week is ready/u }),
      ).toBeTruthy();
      expect(screen.queryByRole('button', { name: ROW })).toBeNull();
    });

    it('waits until an update is put off', async () => {
      await runScenario('updateOptional');
      await openApp('day14');

      expect(screen.queryByRole('button', { name: ROW })).toBeNull();

      await press('Not now');

      expect(screen.getByRole('button', { name: ROW })).toBeTruthy();
    });
  });

  describe('before today is done', () => {
    it('leads to extras and journeys with Oddquest+', async () => {
      await openApp('day14', { store: 'plus' });

      expect(queryWays()).toHaveLength(2);
    });

    it('asks a free person for nothing more', async () => {
      await openApp('day14');

      expect(queryWays()).toHaveLength(0);
    });

    it('opens the journeys from the line about one', async () => {
      await runScenario('day14', { store: 'plus' });

      const { actions } = useStretch.getState();

      actions.startJourney('courage', true);
      actions.openToday(true);
      jest.setSystemTime(at('2026-12-30'));
      await render(<App />);
      await settle();
      await press('Day 1 of 30 Days of Courage');

      expect(screen.queryByRole('button', { name: 'Done it' })).toBeNull();
      expect(screen.getAllByText(/30 Days of Courage/u)).not.toHaveLength(0);
    });
  });

  describe('after today is done', () => {
    it('says what comes tomorrow', async () => {
      await finishToday('free');

      const { children } = screen.getByText(/^Tomorrow: something/u).props;

      await screen.unmount();
      jest.setSystemTime(at('2026-12-29'));

      const next = useStretch.getState().actions.openToday(false);

      expect(children).toBe(
        `Tomorrow: something ${getChallenge(next.challengeId)?.category}`,
      );
    });

    it('shows a free person one row about Oddquest+, and the free journey', async () => {
      await finishToday('free');

      expect(
        screen.getAllByRole('button', { name: /part of Oddquest\+/u }),
      ).toHaveLength(1);
      expect(
        screen.getByRole('button', {
          name: 'Journeys, Try the first three days of one',
        }),
      ).toBeTruthy();
    });

    it('links to extras and journeys with Oddquest+', async () => {
      await finishToday('plus');

      expect(screen.getByRole('button', { name: /^Journeys/u })).toBeTruthy();
      expect(
        screen.getByRole('button', { name: /^Extra challenges/u }),
      ).toBeTruthy();
      expect(
        screen.queryByRole('button', { name: /part of Oddquest\+/u }),
      ).toBeNull();
    });
  });
});
