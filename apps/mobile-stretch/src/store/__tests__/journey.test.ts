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

describe('journeys', () => {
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

  it('gives its days in order, waits for missed ones, then clears', () => {
    expect.assertions(4);

    store.getState().actions.startJourney('courage', true);

    expect([finishOn(0, true), finishOn(1, true)]).toStrictEqual([
      'social-001',
      'social-002',
    ]);

    openOn(2, true);

    expect([finishOn(9, true), finishOn(10, true)]).toStrictEqual([
      'social-003',
      'social-004',
    ]);
    expect(store.getState().journey).toBeUndefined();
    expect(openOn(11, true).source).toBe('daily');
  });

  it('gives a free person the first three days of one', () => {
    expect.assertions(4);

    const { actions } = store.getState();

    expect(actions.startJourney('courage', false)).toBe('done');

    finishOn(0, false);
    finishOn(1, false);
    finishOn(2, false);

    expect(openOn(3, false).source).toBe('daily');
    expect([
      actions.startJourney('play', false),
      actions.startJourney('courage', false),
    ]).toStrictEqual(['needsPlus', 'needsPlus']);
    expect(openOn(4, true).challengeId).toBe('social-004');
  });

  describe('one that waited for Oddquest+', () => {
    it('goes on at once with its next day', () => {
      expect.assertions(2);

      const { id, source } = doFreeDays();

      expect(source).toBe('daily');
      expect(openOn(3, true)).toMatchObject({
        challengeId: 'social-004',
        id,
        journeyId: 'courage',
        source: 'journey',
      });
    });

    it('leaves alone what someone began', () => {
      expect.assertions(2);

      const { challengeId, id } = doFreeDays();

      store.getState().actions.saveDraft(id, {});

      expect(openOn(3, true).challengeId).toBe(challengeId);
      expect(openOn(4, true).challengeId).toBe('social-004');
    });
  });

  it('replaces today’s untouched challenge', () => {
    expect.assertions(2);

    const { actions } = store.getState();
    const { id } = actions.openToday(false);

    jest.setSystemTime(at(today, 10));
    actions.startJourney('courage', false);

    expect(actions.openToday(false)).toMatchObject({
      challengeId: 'social-001',
      id,
      journeyId: 'courage',
      source: 'journey',
      updatedAt: at(today, 10),
    });
    expect(Object.keys(store.getState().entries)).toHaveLength(1);
  });

  it('starts tomorrow when today’s challenge has a draft or is done', () => {
    expect.assertions(3);

    const { actions } = store.getState();
    const { challengeId, id } = actions.openToday(false);

    actions.saveDraft(id, { note: 'Mine' });
    actions.startJourney('courage', false);

    expect(actions.openToday(false).challengeId).toBe(challengeId);

    actions.finish(id, {});
    actions.startJourney('play', false);

    expect(actions.openToday(false).challengeId).toBe(challengeId);
    expect(openOn(1, false).challengeId).toBe('creative-001');
  });

  it('waits for its first day when the clock goes back', () => {
    expect.assertions(2);

    store.getState().actions.startJourney('courage', false);

    expect(openOn(-1, false).source).toBe('daily');
    expect(openOn(0, false).challengeId).toBe('social-001');
  });

  it('starts at day one after another journey on the same day', () => {
    expect.assertions(1);

    const { actions } = store.getState();

    actions.startJourney('courage', true);
    finishOn(0, true);
    actions.startJourney('play', true);

    expect(openOn(1, true).challengeId).toBe('creative-001');
  });

  it('goes on when a clock that was ahead is corrected', () => {
    expect.assertions(3);

    const { actions } = store.getState();

    jest.setSystemTime(at(addDays(today, 30)));
    actions.startJourney('courage', true);
    finishOn(30, true);

    expect(openOn(0, true)).toMatchObject({
      challengeId: 'social-002',
      source: 'journey',
    });
    expect(store.getState().journey?.startedOn).toBe(today);

    finishOn(0, true);

    expect(openOn(1, true).challengeId).toBe('social-003');
  });

  it('counts only days that belong to it', () => {
    expect.assertions(4);

    const { actions } = store.getState();

    // A day of another journey, from while the clock was ahead, done later.
    jest.setSystemTime(at(addDays(today, 30)));
    actions.startJourney('courage', true);

    const old = openOn(30, true);

    openOn(0, true);
    actions.startJourney('play', true);
    actions.finish(old.id, {});

    const next = openOn(0, true);

    expect(old.journeyId).toBe('courage');
    expect(next).toMatchObject({
      challengeId: 'creative-001',
      journeyId: 'play',
    });

    actions.swap(next.id, true);

    expect(finishOn(0, true)).not.toBe('creative-001');
    expect(openOn(1, true)).toMatchObject({
      challengeId: 'creative-002',
      journeyId: 'play',
    });
  });

  it('is not over when its last day could not be saved', () => {
    expect.assertions(3);

    const { actions } = store.getState();

    actions.startJourney('play', true);
    finishOn(0, true);

    const { id } = openOn(1, true);

    phone.failing.add('set');

    expect(actions.finish(id, {})).toBe('notSaved');
    expect(store.getState().journey?.id).toBe('play');

    phone.failing.clear();
    actions.finish(id, {});

    expect(store.getState().journey).toBeUndefined();
  });

  it('goes on after a swapped day', () => {
    expect.assertions(2);

    const { actions } = store.getState();

    actions.startJourney('courage', true);
    actions.swap(actions.openToday(true).id, true);

    expect(finishOn(0, true)).not.toBe('social-001');
    expect(openOn(1, true).challengeId).toBe('social-002');
  });

  it('keeps its place when started again, and refuses an unknown one', () => {
    expect.assertions(3);

    const { actions } = store.getState();

    actions.startJourney('courage', true);
    finishOn(0, true);

    expect(actions.startJourney('courage', true)).toBe('done');
    expect(openOn(1, true).challengeId).toBe('social-002');
    expect(actions.startJourney('unknown', true)).toBe('missing');
  });
});
