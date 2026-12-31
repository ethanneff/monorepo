import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { addDays } from '@/rules/days';
import { at, makePhone } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));
jest.mock('../../challenges/journeys', () => {
  const days: Record<string, string[] | undefined> = {
    courage: ['social-001', 'social-002', 'social-003', 'social-004'],
    play: ['creative-001', 'creative-002'],
  };

  return {
    findJourney: () => undefined,
    getJourney: (id: string) => days[id] && { days: days[id], id, spares: [] },
  };
});

const today = '2026-12-28';

describe('a journey that was stopped', () => {
  let phone = makePhone();
  let store = phone.open();

  const openOn = (offset: number, isPlus: boolean) => {
    jest.setSystemTime(at(addDays(today, offset)));

    return store.getState().actions.openToday(isPlus);
  };

  const finishOn = (offset: number, isPlus: boolean): string => {
    const { challengeId, id } = openOn(offset, isPlus);

    store.getState().actions.finish(id, {});

    return challengeId;
  };

  /** Does the free days of one, and opens the day after them. */
  const doFreeDays = () => {
    store.getState().actions.startJourney('courage', false);
    finishOn(0, false);
    finishOn(1, false);
    finishOn(2, false);

    return openOn(3, false);
  };

  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    phone = makePhone();
    store = phone.open();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('leaves today’s challenge, and gives an ordinary day tomorrow', () => {
    expect.assertions(4);

    const { actions } = store.getState();

    actions.startJourney('courage', true);
    finishOn(0, true);

    const { challengeId, id } = openOn(1, true);

    actions.stopJourney();

    expect(store.getState().journey).toBeUndefined();
    // Without a time, the person's other phones would bring it back.
    expect(store.getState().changedAt.journey).toBe(at(addDays(today, 1)));
    expect(openOn(1, true)).toMatchObject({ challengeId, id });
    expect(openOn(2, true).source).toBe('daily');
  });

  it.each([true, false])(
    'goes on where it was left, with Oddquest+ %s',
    (isPlus) => {
      expect.assertions(3);

      const { actions } = store.getState();

      actions.startJourney('courage', isPlus);
      finishOn(0, isPlus);
      actions.stopJourney();
      openOn(1, isPlus);

      expect(actions.startJourney('courage', isPlus)).toBe('done');
      expect(openOn(1, isPlus).challengeId).toBe('social-002');
      expect(actions.startJourney('play', false)).toBe('needsPlus');
    },
  );

  it('gives no more than three days on the free plan', () => {
    expect.assertions(1);

    const { actions } = store.getState();

    doFreeDays();
    actions.stopJourney();

    expect(actions.startJourney('courage', false)).toBe('needsPlus');
  });

  it('takes up its own day again, also one that someone began', () => {
    expect.assertions(2);

    const { actions } = store.getState();

    actions.startJourney('courage', true);

    const { id } = openOn(0, true);

    actions.saveDraft(id, { note: 'Mine' });
    actions.stopJourney();
    actions.startJourney('courage', true);

    expect(store.getState().journey?.startedOn).toBe(today);
    expect(openOn(0, true)).toMatchObject({ challengeId: 'social-001', id });
  });

  it('counts a step once when yesterday’s is saved after today’s', () => {
    expect.assertions(2);

    const { actions } = store.getState();

    actions.startJourney('courage', true);

    const yesterday = openOn(0, true);

    expect(finishOn(1, true)).toBe(yesterday.challengeId);

    jest.advanceTimersByTime(60_000);
    actions.finish(yesterday.id, {});

    expect(openOn(2, true).challengeId).toBe('social-002');
  });
});
