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
import { addDays } from '../../rules/days';
import { makeEntry } from '../../rules/testing';
import { useStretch } from '../../store/store';
import { at } from '../../store/testing';
import { runScenario } from '../../testing/scenarios';
import { type Entry } from '../../types';
import { answer, LARGEST_TEXT, setTextSize } from '../../ui/testing';
import { getSpoken, getTodayEntry, press, settle } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const YESTERDAY = '2026-12-31';
const TODAY = '2027-01-01';
const OPEN = 'Yesterday’s is still open';
const KEEPS =
  'You can still save yesterday’s, and your 5 days in a row will go on.';

const open = makeEntry(YESTERDAY, {
  challengeId: 'creative-043',
  status: 'active',
});

const toEntries = (entries: Entry[]) =>
  Object.fromEntries(entries.map((entry) => [entry.id, entry]));

/** Opens the app on Friday with these days done, and Thursday's left open. */
const openAfter = async (days: string[], more: Entry[] = [open]) => {
  await runScenario('day14');
  useStretch.setState({
    drafts: {},
    entries: toEntries([...days.map((day) => makeEntry(day)), ...more]),
  });
  jest.setSystemTime(at(TODAY));
  await render(<App />);
  await settle();
};

// Both rest days of the week are used, so a third miss ends the run.
const RUN = [-8, -7, -6, -5, -4].map((offset) => addDays(TODAY, offset));

const openJourney = async (days: string[]) => {
  jest.setSystemTime(at(YESTERDAY));
  await runScenario('day14', { store: 'plus' });

  const { actions } = useStretch.getState();

  useStretch.setState({
    drafts: {},
    entries: toEntries(days.map((day) => makeEntry(day))),
  });
  jest.setSystemTime(at(YESTERDAY));
  actions.startJourney('courage', true);

  const old = actions.openToday(true);

  actions.stopJourney();
  jest.setSystemTime(at(TODAY));
  actions.openToday(true);
  actions.startJourney('courage', true);
  await render(<App />);
  await settle();

  return old;
};

const getOrder = (): string[] =>
  screen
    .getAllByText(/./u)
    .map(({ children }) => children.map(String).join(''));

const getPlace = (text: RegExp | string): number =>
  getOrder().findIndex((line) =>
    typeof text === 'string' ? line === text : text.test(line),
  );

describe('yesterday’s challenge, left open', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at('2026-12-28', 9) });
    jest.spyOn(Linking, 'getInitialURL').mockResolvedValue(null);
    setTextSize(1);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  it('is not asked for when the day counts already', async () => {
    const first = makeEntry(YESTERDAY, { id: 'first', source: 'first' });

    await openAfter([], [first, open]);

    expect(
      screen.getByRole('header', { name: 'Day one is saved' }),
    ).toBeTruthy();
    expect(screen.queryByText(OPEN)).toBeNull();
  });

  it('stays when "Done it" was tapped, also on a day that counts', async () => {
    const first = makeEntry(YESTERDAY, { id: 'first', source: 'first' });

    await openAfter([], [first, open]);
    await act(() => {
      useStretch.getState().actions.saveDraft(open.id, {});
    });

    expect(screen.getByText(OPEN)).toBeTruthy();
  });

  it('comes under today’s', async () => {
    await openAfter([addDays(TODAY, -2)]);

    const today = getPlace(getSpoken(getTodayEntry()));

    expect(today).toBeGreaterThan(-1);
    expect(getPlace(OPEN)).toBeGreaterThan(today);
  });

  it('asks before it goes, also when no run ends', async () => {
    await openAfter([addDays(TODAY, -2)]);
    await press('Let it go');

    expect(
      screen.getByText('That’s all right, but you can’t save it afterwards.'),
    ).toBeTruthy();

    await answer('Keep it open');
    await settle();

    expect(screen.getByText(OPEN)).toBeTruthy();

    await press('Let it go');
    await answer('Let it go');
    await settle();

    expect(screen.queryByText(OPEN)).toBeNull();
  });

  it('says first that a run is at stake, with a way to finish', async () => {
    await openAfter(RUN);

    const today = getPlace(getSpoken(getTodayEntry()));

    expect(getPlace(KEEPS)).toBeLessThan(today);
    expect(getPlace('Finish yesterday’s')).toBeLessThan(today);
    expect(getPlace(OPEN)).toBeGreaterThan(today);
    expect(screen.getAllByText(KEEPS)).toHaveLength(1);

    await press('Finish yesterday’s');
    await press('Done it');
    await press('Save this day');

    expect(useStretch.getState().entries[open.id].status).toBe('done');
  });

  it('puts today’s first at the largest text, and names it on the button', async () => {
    setTextSize(LARGEST_TEXT);
    await openAfter(RUN);

    const today = getPlace(getSpoken(getTodayEntry()));

    expect(getPlace(KEEPS)).toBeGreaterThan(today);
    expect(getPlace(OPEN)).toBeGreaterThan(today);
    expect(screen.queryByRole('button', { name: 'Done it' })).toBeNull();
    expect(screen.getByRole('button', { name: 'I did today’s' })).toBeTruthy();
  });

  it('asks before letting go ends a run, and says how long it is', async () => {
    await openAfter(RUN);
    await press('Let it go');

    expect(screen.getByText(/your 5 days in a row will end\./u)).toBeTruthy();

    await answer('Keep it open');
    await settle();

    expect(screen.getByText(OPEN)).toBeTruthy();

    await press('Let it go');
    await answer('Let it go');
    await settle();

    expect(screen.queryByText(OPEN)).toBeNull();
    expect(screen.getByText(/^Your 5 days in a row ended/u)).toBeTruthy();
  });

  it('still says what a run needs once today’s is done', async () => {
    await openAfter([...RUN, TODAY]);

    expect(screen.getByRole('header', { name: 'Today is done' })).toBeTruthy();
    expect(screen.getByText(KEEPS)).toBeTruthy();
  });

  describe('with a week to look back on', () => {
    const WEEK = 'Your week is ready';

    // A week ends on Sunday, so this one is over on Monday the 4th.
    const openOnMonday = async (store: 'free' | 'trial', more: Entry[]) => {
      const days = ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'];

      jest.setSystemTime(at('2026-12-23'));
      await runScenario('day14', { store });
      useStretch.setState({
        drafts: {},
        entries: toEntries([...days.map((day) => makeEntry(day)), ...more]),
        recapWeek: undefined,
      });
      jest.setSystemTime(at('2027-01-04'));
      await render(<App />);
      await settle();
    };

    const sunday = makeEntry('2027-01-03', {
      challengeId: 'creative-043',
      status: 'active',
    });

    it('shows it under today’s and yesterday’s, and still once today is done', async () => {
      await openOnMonday('free', [sunday]);

      const today = getPlace(getSpoken(getTodayEntry()));

      expect(getPlace(OPEN)).toBeGreaterThan(today);
      expect(getPlace(WEEK)).toBeGreaterThan(getPlace(OPEN));

      await act(() => {
        useStretch.getState().actions.finish(getTodayEntry().id, {});
      });
      await settle();

      expect(
        screen.getByRole('header', { name: 'Today is done' }),
      ).toBeTruthy();
      expect(getPlace(WEEK)).toBeGreaterThan(getPlace(OPEN));
    });

    it('shows it under today’s in the last days of a trial', async () => {
      await openOnMonday('trial', []);

      const today = getPlace(getSpoken(getTodayEntry()));

      expect(getPlace(/^Your free trial ends/u)).toBeLessThan(today);
      expect(getPlace(/^Your free trial ends/u)).toBeGreaterThan(-1);
      expect(getPlace(WEEK)).toBeGreaterThan(today);
    });
  });

  describe('in a journey that was started again', () => {
    it('shows the same day once, as today’s', async () => {
      const old = await openJourney([addDays(TODAY, -2)]);

      expect(getTodayEntry().challengeId).toBe(old.challengeId);
      expect(screen.getAllByText(getSpoken(old))).toHaveLength(1);
      expect(screen.queryByText(OPEN)).toBeNull();
      expect(screen.queryByLabelText(/Thursday, still open/u)).toBeNull();
    });

    it('shows it once with a run at stake, which can still be kept', async () => {
      const old = await openJourney(RUN);

      expect(screen.getAllByText(getSpoken(old))).toHaveLength(1);
      expect(screen.queryByText(OPEN)).toBeNull();
      expect(screen.getByLabelText(/Thursday, still open/u)).toBeTruthy();
      expect(screen.getByText(KEEPS)).toBeTruthy();
      expect(
        screen.getByRole('button', { name: 'Finish yesterday’s' }),
      ).toBeTruthy();
    });
  });
});
