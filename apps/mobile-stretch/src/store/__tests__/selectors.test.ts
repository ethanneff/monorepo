import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { makeEntry } from '@/rules/testing';
import { type Entry } from '@/types';
import {
  getOpenDrafts,
  selectCategoryPoints,
  selectDone,
  selectExtras,
  selectMeter,
  selectRecapDue,
  selectStreak,
  selectToday,
} from '../selectors';
import { at, makePhone } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const sunday = '2026-12-27';
const monday = '2026-12-28';
const week = '2026-12-21';

const makeState = (...entries: Entry[]) => ({
  ...makePhone().open().getState(),
  entries: Object.fromEntries(entries.map((entry) => [entry.id, entry])),
});

describe('selectors', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('finds today’s entry among extras, swaps, and the first challenge', () => {
    expect.assertions(2);

    const daily = makeEntry(monday, { challengeId: 'd', status: 'active' });
    const state = makeState(
      makeEntry(monday, { challengeId: 'a', source: 'extra' }),
      makeEntry(monday, { challengeId: 'b', status: 'swapped' }),
      makeEntry(monday, { challengeId: 'c', source: 'first' }),
      daily,
    );

    expect(selectToday(state, monday)).toBe(daily);
    expect(selectToday(state, sunday)).toBeUndefined();
  });

  it('prefers the finished one when two phones each made an entry', () => {
    expect.assertions(1);

    const done = makeEntry(monday, { challengeId: 'b' });

    expect(
      selectToday(
        makeState(makeEntry(monday, { status: 'active' }), done),
        monday,
      ),
    ).toBe(done);
  });

  it('finds what was begun and is no longer shown, newest first', () => {
    expect.assertions(3);

    const open = { status: 'active' } as const;
    const older = makeEntry('2026-12-20', { ...open, source: 'extra' });
    const newer = makeEntry(sunday, open);
    const blank = makeEntry('2026-12-22', open);
    const bare = makeEntry('2026-12-23', open);
    const swapped = makeEntry('2026-12-24', { status: 'swapped' });
    const current = makeEntry(monday, open);
    // Another phone let go of these while someone wrote about them here.
    const swappedToday = makeEntry(monday, { status: 'swapped' });
    const putBack = makeEntry('2026-12-19', { ...open, deletedAt: 5 });
    const all = [
      older,
      newer,
      blank,
      bare,
      swapped,
      swappedToday,
      putBack,
      current,
    ];
    const state = {
      ...makeState(...all),
      drafts: {
        [blank.id]: { note: ' ' },
        [current.id]: { note: 'Today' },
        [newer.id]: { longer: 4 as const },
        [older.id]: { photo: 'a.png' },
        [putBack.id]: { note: 'Put back there' },
        [swapped.id]: { note: 'Swapped there' },
        [swappedToday.id]: { note: 'Just now' },
      },
    };

    const later = { ...state, seed: 'x' };

    expect(getOpenDrafts(state, monday)).toStrictEqual([
      swappedToday,
      newer,
      swapped,
      older,
      putBack,
    ]);
    expect(getOpenDrafts(later, monday)).toBe(getOpenDrafts(state, monday));
    expect(getOpenDrafts(state, '2026-12-29')).toContain(current);
  });

  it('lists today’s extras', () => {
    expect.assertions(1);

    const extra = makeEntry(monday, { challengeId: 'a', source: 'extra' });
    const state = makeState(
      extra,
      makeEntry(monday),
      makeEntry(sunday, { source: 'extra' }),
    );

    expect(selectExtras(state, monday)).toStrictEqual([extra]);
  });

  it('lists what is done, newest first, without deleted ones', () => {
    expect.assertions(1);

    const morning = makeEntry(monday, { challengeId: 'a', finishedAt: 1 });
    const evening = makeEntry(monday, { challengeId: 'b', finishedAt: 2 });
    const older = makeEntry(sunday, { finishedAt: 3 });

    expect(
      selectDone(
        makeState(
          older,
          morning,
          evening,
          makeEntry(monday, { challengeId: 'x', deletedAt: 1 }),
          makeEntry(monday, { challengeId: 'y', status: 'active' }),
        ),
      ),
    ).toStrictEqual([evening, morning, older]);
  });

  it('works out the streak, the meter, and points by category', () => {
    expect.assertions(3);

    const state = makeState(
      makeEntry(sunday, { challengeId: 'mindful-001', longer: 5 }),
      makeEntry(monday, { challengeId: 'social-001', longer: 5, note: 'Hi' }),
      makeEntry(monday, { challengeId: 'mindful-002' }),
      makeEntry(monday, { challengeId: 'retired' }),
    );

    expect(selectStreak(state, monday)).toMatchObject({ current: 2, total: 2 });
    expect(selectMeter(state, monday)).toBe(100);
    expect(selectCategoryPoints(state)).toStrictEqual({
      adventurous: 0,
      creative: 0,
      mindful: 25,
      reflective: 0,
      social: 20,
    });
  });

  it('gives the same object until entries change, so screens can use it', () => {
    expect.assertions(4);

    const state = makeState(makeEntry(monday));
    const later = { ...state, drafts: { a: { note: 'b' } } };

    expect(selectDone(later)).toBe(selectDone(state));
    expect(selectStreak(later, monday)).toBe(selectStreak(state, monday));
    expect(selectCategoryPoints(later)).toBe(selectCategoryPoints(state));
    expect(selectExtras(later, monday)).toBe(selectExtras(state, monday));
  });

  describe('selectRecapDue', () => {
    const state = makeState(makeEntry('2026-12-23'));

    it('is due from Sunday at 17:00 through the next week', () => {
      expect.assertions(5);

      expect(selectRecapDue(state, at('2026-12-26', 18))).toBeUndefined();
      expect(selectRecapDue(state, at(sunday, 16))).toBeUndefined();
      expect(selectRecapDue(state, at(sunday, 17))).toBe(week);
      expect(selectRecapDue(state, at(monday))).toBe(week);
      expect(selectRecapDue(state, at('2027-01-03', 17))).toBeUndefined();
    });

    it('waits a week for someone who began on Friday or later', () => {
      expect.assertions(2);

      const begun = makeState(makeEntry('2026-12-25'));
      const kept = makeState(makeEntry('2026-12-25'), makeEntry('2026-12-30'));

      expect(selectRecapDue(begun, at(sunday, 18))).toBeUndefined();
      expect(selectRecapDue(kept, at('2027-01-03', 18))).toBe('2026-12-28');
    });

    it('is due after one was shown while the clock was ahead', () => {
      expect.assertions(2);

      const early = { ...state, recapWeek: '2027-03-01' };

      expect(selectRecapDue(early, at(sunday, 18))).toBe(week);
      expect(
        selectRecapDue({ ...early, recapWeek: week }, at(sunday, 18)),
      ).toBeUndefined();
    });

    it('shows no older recap when flying west after one', () => {
      expect.assertions(1);

      const both = makeState(makeEntry('2026-12-16'), makeEntry('2026-12-23'));

      expect(
        selectRecapDue({ ...both, recapWeek: week }, at(sunday, 15)),
      ).toBeUndefined();
    });

    it('is not due once shown, or for a week with nothing done', () => {
      expect.assertions(3);

      const phone = makePhone();
      const store = phone.open();

      store.setState({ entries: state.entries });
      store.getState().actions.showRecap(week);

      expect(
        selectRecapDue(phone.open().getState(), at(sunday, 18)),
      ).toBeUndefined();
      expect(
        selectRecapDue(makeState(makeEntry('2026-12-15')), at(sunday, 18)),
      ).toBeUndefined();
      expect(
        selectRecapDue(
          makeState(makeEntry('2026-12-23', { status: 'active' })),
          at(sunday, 18),
        ),
      ).toBeUndefined();
    });
  });
});
