import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { addDays } from '@shared/time';
import { getJourney } from '@/challenges/journeys';
import { at, makePhone } from '@/store/testing';
import { getJourneyLine } from '../getJourneyLine';
import { getLeftOpen } from '../getLeftOpen';
import { getSwapsLeft } from '../getSwapsLeft';
import { getTomorrow } from '../getTomorrow';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const today = '2026-12-28';
const tomorrow = '2026-12-29';
const [first] = getJourney('courage')?.days ?? [];
const phone = { store: makePhone().open() };

const getState = () => phone.store.getState();
const actions = () => getState().actions;
const leftOpen = () => getLeftOpen(getState(), Date.now());
const getPromised = () =>
  getTomorrow(getState(), today, false).map(({ id }) => id);

const getSwaps = (isPlus: boolean) =>
  getSwapsLeft(Object.values(getState().entries), today, { isPlus });

const finishToday = () => {
  const { id } = actions().openToday(false);

  actions().finish(id, { longer: 4 });

  return getState().entries[id];
};

const openTomorrow = () => {
  jest.setSystemTime(at(tomorrow));

  return actions().openToday(false);
};

describe('plans', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    phone.store = makePhone().open();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('getTomorrow', () => {
    it('is the challenge that really comes', () => {
      finishToday();

      const promised = getPromised();

      expect(promised).toContain(openTomorrow().challengeId);
    });

    it('has the same kind for a light day and a dark one', () => {
      finishToday();

      const categories = Array.from({ length: 60 }, (_, index) =>
        getTomorrow(
          {
            ...getState(),
            choices: { ...getState().choices, comfort: 3 },
            seed: `seed ${index}`,
          },
          '2027-06-15',
          false,
        ).map(({ category }) => category),
      );

      expect(categories.some(({ length }) => length > 1)).toBe(true);
      expect(categories.every((all) => new Set(all).size === 1)).toBe(true);
    });

    it('knows the next day of a journey', () => {
      actions().startJourney('noticing', false);
      finishToday();

      expect(getPromised()).toStrictEqual(['creative-002']);
      expect(openTomorrow().challengeId).toBe('creative-002');
    });

    it('knows a journey that starts tomorrow', () => {
      const { id } = actions().openToday(false);

      // A journey replaces what was just done, so today must not be its first.
      phone.store.setState((state) => {
        state.entries[id].challengeId = 'creative-001';
      });
      actions().finish(id, { longer: 4 });
      actions().startJourney('courage', false);

      expect(getPromised()).toStrictEqual([first]);
      expect(openTomorrow().challengeId).toBe(first);
    });

    it('knows that a journey replaces what was done today', () => {
      const { id } = actions().openToday(false);

      phone.store.setState((state) => {
        state.entries[id].challengeId = first;
      });
      actions().finish(id, { longer: 4 });
      actions().startJourney('courage', false);

      const promised = getPromised();

      expect(promised).not.toContain(first);
      expect(promised).toContain(openTomorrow().challengeId);
    });
  });

  describe('getJourneyLine', () => {
    it('counts the days of a journey, before and after each is done', () => {
      actions().startJourney('noticing', false);

      const open = actions().openToday(false);

      expect(getJourneyLine(getState(), open)).toBe(
        'Day 1 of 30 Days of Noticing',
      );
      expect(getJourneyLine(getState(), finishToday())).toBe(
        'Day 1 of 30 Days of Noticing',
      );
      expect(getJourneyLine(getState(), openTomorrow())).toBe(
        'Day 2 of 30 Days of Noticing',
      );
    });

    it('says when a journey is finished', () => {
      actions().startJourney('noticing', false);

      const last = finishToday();
      const before = Array.from({ length: 29 }, (_, index) => ({
        ...last,
        day: addDays(last.day, index - 29),
        id: String(index),
      }));
      const entries = Object.fromEntries(
        [...before, last].map((entry) => [entry.id, entry]),
      );

      expect(getJourneyLine({ entries }, last)).toBe(
        'You finished 30 Days of Noticing',
      );
    });

    it('still says which day it is after the journey was stopped', () => {
      actions().startJourney('noticing', false);
      actions().openToday(false);
      actions().stopJourney();

      const last = finishToday();

      expect(getJourneyLine(getState(), last)).toBe(
        'Day 1 of 30 Days of Noticing',
      );
    });

    it('has nothing to say about other challenges', () => {
      expect(getJourneyLine(getState(), finishToday())).toBeUndefined();
    });
  });

  describe('getSwapsLeft', () => {
    it.each([
      { count: 1, isPlus: false, last: 'needsPlus' },
      { count: 3, isPlus: true, last: 'limit' },
    ])('agrees with the store on $count', ({ count, isPlus, last }) => {
      const swap = () => actions().swap(actions().openToday(isPlus).id, isPlus);

      for (let left = count; left > 0; left -= 1) {
        expect(getSwaps(isPlus)).toBe(left);
        expect(swap()).toBe('done');
      }

      expect(getSwaps(isPlus)).toBe(0);
      expect(swap()).toBe(last);
    });

    it('swaps for free what new choices leave out', () => {
      actions().swap(actions().openToday(false).id, false);

      const { id } = actions().openToday(false);

      phone.store.setState((state) => {
        state.entries[id].challengeId = 'social-040';
      });

      expect(getSwaps(false)).toBe(0);
      expect(actions().swap(id, false)).toBe('needsPlus');

      actions().setChoices({
        ...getState().choices,
        exclusions: ['strangers'],
      });

      expect(actions().swap(id, false)).toBe('done');
    });

    it('says before the tap that it is free', () => {
      actions().swap(actions().openToday(false).id, false);

      const entries = Object.values(getState().entries);

      expect(
        getSwapsLeft(entries, today, { isPlus: false, isUnsuited: true }),
      ).toBe(1);
      expect(getSwapsLeft(entries, today, { isPlus: false })).toBe(0);
    });
  });

  describe('getLeftOpen', () => {
    it('has nothing two days later, when nothing was begun', () => {
      const { id } = actions().openToday(false);

      actions().saveDraft(id, {});
      jest.setSystemTime(at('2026-12-30'));

      expect(leftOpen()).toBeUndefined();
    });

    it('finds a draft from an earlier day at any time', () => {
      const entry = actions().openToday(false);

      actions().saveDraft(entry.id, { note: 'Half a thought' });
      jest.setSystemTime(at('2027-01-04'));

      expect(leftOpen()).toMatchObject({ entry, hasDraft: true });
    });

    it('keeps yesterday’s challenge until the next day ends', () => {
      const entry = actions().openToday(false);

      jest.setSystemTime(at(tomorrow, 0));

      expect(leftOpen()).toMatchObject({ entry, hasDraft: false });

      actions().saveDraft(entry.id, {});
      jest.setSystemTime(at(tomorrow, 23));

      expect(leftOpen()).toMatchObject({ entry, hasDraft: false });

      actions().putBack(entry.id);

      expect(leftOpen()).toBeUndefined();
    });

    it('has nothing after a finished day', () => {
      finishToday();
      jest.setSystemTime(at(tomorrow, 0));

      expect(leftOpen()).toBeUndefined();
    });
  });
});
