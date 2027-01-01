import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { at, makePhone } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const today = '2026-12-28';

describe('today', () => {
  let store = makePhone().open();

  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    store = makePhone().open();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('openToday', () => {
    it('makes one entry a day', () => {
      expect.assertions(3);

      const { actions } = store.getState();
      const first = actions.openToday(false);

      expect(first).toMatchObject({
        day: today,
        source: 'daily',
        status: 'active',
        updatedAt: -at(today),
      });

      jest.setSystemTime(at(today, 22));

      expect(actions.openToday(false)).toBe(first);

      jest.setSystemTime(at('2026-12-29'));

      expect(actions.openToday(false).day).toBe('2026-12-29');
    });

    it('keeps the challenge when choices change', () => {
      expect.assertions(1);

      const { actions } = store.getState();
      const first = actions.openToday(false);

      actions.setChoices({
        comfort: 3,
        exclusions: ['goingOut', 'physical', 'spending', 'strangers'],
        interests: ['social'],
      });

      expect(actions.openToday(false)).toBe(first);
    });

    it('finds the same entry when the clock goes back a day', () => {
      expect.assertions(2);

      const { actions } = store.getState();
      const first = actions.openToday(false);

      jest.setSystemTime(at('2026-12-29'));
      actions.openToday(false);
      jest.setSystemTime(at(today));

      expect(actions.openToday(false)).toBe(first);
      expect(Object.keys(store.getState().entries)).toHaveLength(2);
    });

    it('gives a daily challenge after the first one and beside extras', () => {
      expect.assertions(1);

      const { actions } = store.getState();

      actions.startFirst('mindful-001');
      actions.startExtra('mindful-002', true);

      expect(actions.openToday(false).source).toBe('daily');
    });

    it('never repeats a challenge from the same day', () => {
      expect.assertions(2);

      const saved = { 'stretch/stretch': '{"state":{"seed":"one"}}' };
      const { challengeId } = makePhone(saved)
        .open()
        .getState()
        .actions.openToday(false);
      const { actions } = makePhone(saved).open().getState();

      actions.startFirst(challengeId);

      const daily = actions.openToday(false);

      expect(daily.source).toBe('daily');
      expect(daily.challengeId).not.toBe(challengeId);
    });
  });

  describe('swap', () => {
    it('gives another challenge and remembers the old one', () => {
      expect.assertions(4);

      const { actions } = store.getState();
      const old = actions.openToday(false);

      jest.setSystemTime(at(today, 10));

      expect(actions.swap(old.id, false)).toBe('done');
      expect(store.getState().entries[old.id]).toMatchObject({
        status: 'swapped',
        updatedAt: at(today, 10),
      });

      const fresh = actions.openToday(false);

      expect(fresh.challengeId).not.toBe(old.challengeId);
      expect(fresh).toMatchObject({ day: today, status: 'active' });
    });

    it('allows one a day on the free plan and offers more', () => {
      expect.assertions(3);

      const { actions } = store.getState();

      actions.swap(actions.openToday(false).id, false);

      const kept = actions.openToday(false);

      expect(actions.swap(kept.id, false)).toBe('needsPlus');
      expect(actions.openToday(false)).toBe(kept);

      jest.setSystemTime(at('2026-12-29'));

      expect(actions.swap(actions.openToday(false).id, false)).toBe('done');
    });

    it('allows three a day with Oddquest+', () => {
      expect.assertions(2);

      const { actions } = store.getState();
      const swap = (isPlus: boolean) =>
        actions.swap(actions.openToday(isPlus).id, isPlus);

      expect([swap(true), swap(true), swap(true), swap(true)]).toStrictEqual([
        'done',
        'done',
        'done',
        'limit',
      ]);
      expect(swap(false)).toBe('limit');
    });

    it('swaps once for two quick taps, and never something finished', () => {
      expect.assertions(3);

      const { actions } = store.getState();
      const { id } = actions.openToday(true);

      actions.swap(id, true);

      expect(actions.swap(id, true)).toBe('missing');

      const next = actions.openToday(true);

      actions.finish(next.id, {});

      expect(actions.swap(next.id, true)).toBe('missing');
      expect(Object.keys(store.getState().entries)).toHaveLength(2);
    });

    it('gives yesterday’s open challenge a replacement for yesterday', () => {
      expect.assertions(2);

      const { actions } = store.getState();
      const { id } = actions.openToday(false);

      jest.setSystemTime(at('2026-12-29'));
      actions.swap(id, false);

      const days = Object.values(store.getState().entries).map(
        ({ day }) => day,
      );

      expect(days).toStrictEqual([today, today]);
      expect(actions.swap(actions.openToday(false).id, false)).toBe('done');
    });
  });

  describe('swap with a draft', () => {
    it('changes nothing until the draft may be discarded', () => {
      expect.assertions(5);

      const { actions } = store.getState();
      const { id } = actions.openToday(false);

      actions.saveDraft(id, { note: 'Mine' });

      const { drafts, entries } = store.getState();

      expect(actions.swap(id, false)).toBe('hasDraft');
      expect(actions.swap(id, false, { discardDraft: false })).toBe('hasDraft');
      expect(store.getState()).toMatchObject({ drafts, entries });
      expect(actions.swap(id, false, { discardDraft: true })).toBe('done');
      expect(store.getState().drafts).toStrictEqual({});
    });

    it('does not ask about an empty draft, or when there is no swap', () => {
      expect.assertions(2);

      const { actions } = store.getState();
      const { id } = actions.openToday(false);

      actions.saveDraft(id, { note: ' ' });

      expect(actions.swap(id, false)).toBe('done');

      const next = actions.openToday(false);

      actions.saveDraft(next.id, { note: 'Mine' });

      expect(actions.swap(next.id, false)).toBe('needsPlus');
    });
  });

  describe('startExtra', () => {
    it('allows three a day with Oddquest+', () => {
      expect.assertions(2);

      const { actions } = store.getState();
      const start = (id: string) => actions.startExtra(id, true);

      expect([
        start('mindful-001'),
        start('mindful-002'),
        start('mindful-003'),
        start('mindful-004'),
      ]).toStrictEqual(['done', 'done', 'done', 'limit']);

      jest.setSystemTime(at('2026-12-29'));

      expect(start('mindful-004')).toBe('done');
    });

    it('needs Oddquest+', () => {
      expect.assertions(2);

      expect(store.getState().actions.startExtra('mindful-001', false)).toBe(
        'needsPlus',
      );
      expect(store.getState().entries).toStrictEqual({});
    });

    it('makes one entry for two quick taps', () => {
      expect.assertions(2);

      const { actions } = store.getState();

      actions.startExtra('mindful-001', true);

      expect(actions.startExtra('mindful-001', true)).toBe('done');
      expect(Object.values(store.getState().entries)).toMatchObject([
        { challengeId: 'mindful-001', source: 'extra', status: 'active' },
      ]);
    });

    it('refuses a challenge that does not exist', () => {
      expect.assertions(1);

      expect(store.getState().actions.startExtra('unknown', true)).toBe(
        'missing',
      );
    });
  });
});
