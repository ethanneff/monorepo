import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { File } from 'expo-file-system';
import { getAccess } from '@/access';
import { getChallenge } from '@/challenges/library';
import { now, setClockOffset } from '@/clock';
import { getDay } from '@/rules/days';
import { getLevel, getPoints } from '@/rules/points';
import { getPhotoUri } from '@/store/photos';
import { selectDone, selectStreak, selectToday } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { moveClock, resetClock } from '../memory';
import { runScenario, scenarios } from '../scenarios';
import { type ScenarioName } from '../types';

const DAY = 86_400_000;
const HOUR = 3_600_000;

const getState = () => useStretch.getState();

const getResult = () => {
  const state = getState();
  const points = selectDone(state).reduce(
    (total, entry) => total + getPoints(entry),
    0,
  );

  return {
    isPlus: getAccess().isPlus,
    level: getLevel(points).level,
    streak: selectStreak(state, getDay(now())).current,
  };
};

describe('scenarios', () => {
  beforeEach(() => {
    getState().actions.removeAll();
    resetClock();
  });

  afterEach(() => {
    jest.useRealTimers();
    setClockOffset(0);
  });

  it.each([
    ['day1', { isPlus: false, level: 1, streak: 1 }],
    ['day2', { isPlus: false, level: 1, streak: 1 }],
    ['day7', { isPlus: false, level: 2, streak: 6 }],
    ['day14', { isPlus: false, level: 3, streak: 12 }],
    ['day30', { isPlus: false, level: 4, streak: 25 }],
    ['missedWeek', { isPlus: false, level: 3, streak: 0 }],
    ['year', { isPlus: true, level: 15, streak: 84 }],
  ] as const)('%s gives its streak, level and access', async (name, result) => {
    await runScenario(name);

    expect(getResult()).toStrictEqual(result);
    expect(scenarios[name].result).toStrictEqual(result);
  });

  it.each(
    [
      '2026-03-09T00:05:00',
      '2026-11-01T01:30:00',
      '2027-01-01T23:55:00',
      '2027-01-03T12:00:00',
    ].flatMap((time) =>
      (['day1', 'day14', 'day30', 'missedWeek', 'year'] as const).map(
        (name) => ({ name, time }),
      ),
    ),
  )('gives the same for $name on $time', async ({ name, time }) => {
    jest.useFakeTimers({ now: new Date(time) });

    await runScenario(name);

    expect(getResult()).toStrictEqual(scenarios[name].result);
  });

  it('starts over with new, as on a first visit', async () => {
    await runScenario('day30');
    await runScenario('new');

    expect(getState().entries).toStrictEqual({});
    expect(getState().onboarding).toStrictEqual({ step: 'welcome' });
  });

  it('leaves today open, with memories that are complete', async () => {
    await runScenario('year');

    const state = getState();
    const done = selectDone(state);
    const photos = done
      .map(({ photo }) => photo)
      .filter((photo) => photo !== undefined);

    expect(selectToday(state, getDay(now()))).toBeUndefined();
    expect(
      done.map(({ challengeId }) => getChallenge(challengeId)),
    ).not.toContain(undefined);
    expect(
      Math.max(...done.map(({ finishedAt }) => Number(finishedAt))),
    ).toBeLessThanOrEqual(now());
    expect(photos.length).toBeGreaterThan(5);
    expect(new File(getPhotoUri(photos[0])).exists).toBe(true);
  });

  it.each([
    ['trial', true],
    ['plus', true],
    ['cancelled', true],
    ['free', false],
    ['expired', false],
    ['refunded', false],
    ['trialUsed', false],
    ['failing', false],
  ] as const)('%s gives its access', async (name: ScenarioName, isPlus) => {
    await runScenario(name);

    expect(getAccess().isPlus).toBe(isPlus);
  });

  it('keeps Oddquest+ when the store then goes offline', async () => {
    await runScenario('plus');
    await runScenario('offline');

    expect(getAccess().isPlus).toBe(true);
  });

  it('changes only the store when someone is already past onboarding', async () => {
    await runScenario('day2');
    const { entries } = getState();
    await runScenario('plus');

    expect(getState().entries).toBe(entries);
  });

  it('gives a store state to any day', async () => {
    await runScenario('day14', { store: 'trial' });

    expect(getAccess()).toMatchObject({
      isPlus: true,
      subscription: { isTrial: true },
    });
  });

  it('moves the clock by days and hours, and back', async () => {
    await runScenario('clock', { days: 2, hours: 3 });

    expect(Math.abs(now() - Date.now() - 2 * DAY - 3 * HOUR)).toBeLessThan(
      2 * HOUR,
    );

    await runScenario('clock');

    expect(Math.abs(now() - Date.now())).toBeLessThan(1000);
  });

  it('moves a day by the calendar when the clocks change', () => {
    jest.useFakeTimers({ now: new Date('2026-03-07T12:00:00') });

    moveClock({ days: 1, hours: 0 });

    expect(new Date(now()).getHours()).toBe(12);
    expect(getDay(now())).toBe('2026-03-08');
  });
});
