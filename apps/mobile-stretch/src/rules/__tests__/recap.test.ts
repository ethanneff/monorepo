import { describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import type { Category, Rating } from '../../types';
import { getRecap } from '../recap';
import { makeEntry } from '../testing';

const week = '2026-12-21';

const categories: Record<string, Category> = {
  a: 'adventurous',
  c: 'creative',
  m: 'mindful',
};

const getCategory = (challengeId: string) => categories[challengeId];

const none = {
  adventurous: 0,
  creative: 0,
  mindful: 0,
  reflective: 0,
  social: 0,
};

const pace = (day: string, value: Rating) => ({ day, pace: value });

describe('getRecap', () => {
  it('is empty for a quiet week', () => {
    expect.assertions(1);

    expect(
      getRecap({ entries: [], getCategory, paces: [], week }),
    ).toStrictEqual({
      activeDays: 0,
      bestEntry: undefined,
      categories: none,
      change: undefined,
      week,
    });
  });

  it('counts active days and finished entries by category', () => {
    expect.assertions(2);

    const entries = [
      makeEntry(week, { challengeId: 'a' }),
      makeEntry(week, { challengeId: 'c' }),
      makeEntry(addDays(week, 2), { challengeId: 'a' }),
      makeEntry(addDays(week, 6), { challengeId: 'm' }),
    ];
    const recap = getRecap({ entries, getCategory, paces: [], week });

    expect(recap.activeDays).toBe(3);
    expect(recap.categories).toStrictEqual({
      ...none,
      adventurous: 2,
      creative: 1,
      mindful: 1,
    });
  });

  it('skips unknown challenges in categories but keeps the active day', () => {
    expect.assertions(2);

    const recap = getRecap({
      entries: [makeEntry(week, { challengeId: 'gone' })],
      getCategory,
      paces: [],
      week,
    });

    expect(recap.activeDays).toBe(1);
    expect(recap.categories).toStrictEqual(none);
  });

  it('leaves out other weeks, deleted, and unfinished entries', () => {
    expect.assertions(2);

    const entries = [
      makeEntry(addDays(week, -1), { challengeId: 'a' }),
      makeEntry(addDays(week, 7), { challengeId: 'a' }),
      makeEntry(week, { challengeId: 'a', deletedAt: 1 }),
      makeEntry(week, { challengeId: 'c', status: 'active' }),
      makeEntry(week, { challengeId: 'm', status: 'swapped' }),
    ];
    const recap = getRecap({ entries, getCategory, paces: [], week });

    expect(recap.activeDays).toBe(0);
    expect(recap.bestEntry).toBeUndefined();
  });

  it('picks the entry that felt longest, then the one with most points', () => {
    expect.assertions(2);

    const best = makeEntry(addDays(week, 3), { challengeId: 'c', longer: 5 });
    const rich = makeEntry(addDays(week, 1), {
      challengeId: 'm',
      longer: 5,
      note: 'Yes',
    });
    const other = makeEntry(week, { challengeId: 'a', longer: 4, note: 'x' });

    expect(
      getRecap({ entries: [other, best, rich], getCategory, paces: [], week })
        .bestEntry,
    ).toBe(rich);
    expect(
      getRecap({ entries: [other, best], getCategory, paces: [], week })
        .bestEntry,
    ).toBe(best);
  });

  it('is undefined until this week is answered', () => {
    expect.assertions(2);

    const start = pace('2026-12-14', 2);

    expect(
      getRecap({ entries: [], getCategory, paces: [start], week }).change,
    ).toBeUndefined();
    expect(
      getRecap({ entries: [], getCategory, paces: [], week }).change,
    ).toBeUndefined();
  });

  it('is this week minus the starting pace', () => {
    expect.assertions(2);

    const start = pace('2026-12-14', 2);

    expect(
      getRecap({
        entries: [],
        getCategory,
        paces: [pace(addDays(week, 6), 4), start],
        week,
      }).change,
    ).toBe(2);
    expect(
      getRecap({
        entries: [],
        getCategory,
        paces: [start, pace(addDays(week, 5), 1)],
        week,
      }).change,
    ).toBe(-1);
  });

  it('keeps the first answer as the start when it falls in the same week', () => {
    expect.assertions(2);

    const first = pace(addDays(week, 1), 3);

    expect(
      getRecap({ entries: [], getCategory, paces: [first], week }).change,
    ).toBeUndefined();
    expect(
      getRecap({
        entries: [],
        getCategory,
        paces: [first, pace(addDays(week, 6), 5)],
        week,
      }).change,
    ).toBe(2);
  });
});
