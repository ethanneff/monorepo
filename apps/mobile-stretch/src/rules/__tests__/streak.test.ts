import { describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { getRestDays, getStreak } from '../streak';
import { makeEntry } from '../testing';

const monday = '2026-12-21';

const entriesFor = (days: string[]) => days.map((day) => makeEntry(day));

const weekOffsets = (offsets: number[], start = monday) =>
  offsets.map((offset) => addDays(start, offset));

describe('getStreak', () => {
  it('is empty with no entries', () => {
    expect.assertions(1);

    expect(getStreak([], monday)).toStrictEqual({
      current: 0,
      longest: 0,
      restsLeft: 2,
      total: 0,
    });
  });

  it('keeps the chain with 5 active days and 2 missed', () => {
    expect.assertions(1);

    const entries = entriesFor(weekOffsets([0, 1, 2, 3, 4]));

    expect(getStreak(entries, addDays(monday, 7))).toStrictEqual({
      current: 5,
      longest: 5,
      restsLeft: 2,
      total: 5,
    });
  });

  it('ends the chain on a third miss in one week', () => {
    expect.assertions(2);

    const entries = entriesFor(weekOffsets([0, 1, 2, 3]));

    expect(getStreak(entries, addDays(monday, 7)).current).toBe(0);
    expect(getStreak(entries, addDays(monday, 6)).current).toBe(4);
  });

  it('starts a new chain after the break and keeps the longest', () => {
    expect.assertions(1);

    const entries = entriesFor(weekOffsets([0, 1, 2, 3, 7, 8]));

    expect(getStreak(entries, addDays(monday, 8))).toStrictEqual({
      current: 2,
      longest: 4,
      restsLeft: 2,
      total: 6,
    });
  });

  it('uses one rest from each week when Sunday and Monday are missed', () => {
    expect.assertions(1);

    const entries = entriesFor([
      ...weekOffsets([0, 1, 2, 3, 4, 5]),
      ...weekOffsets([1, 2, 3, 4, 5, 6], addDays(monday, 7)),
    ]);

    expect(getStreak(entries, addDays(monday, 13))).toStrictEqual({
      current: 12,
      longest: 12,
      restsLeft: 1,
      total: 12,
    });
  });

  it('does not count today as missed until it ends', () => {
    expect.assertions(2);

    const entries = entriesFor(weekOffsets([0, 1]));

    expect(getStreak(entries, addDays(monday, 4))).toMatchObject({
      current: 2,
      restsLeft: 0,
    });
    expect(getStreak(entries, addDays(monday, 3))).toMatchObject({
      current: 2,
      restsLeft: 1,
    });
  });

  it('does not count days before the first entry as missed', () => {
    expect.assertions(1);

    const entries = entriesFor([addDays(monday, 5)]);

    expect(getStreak(entries, addDays(monday, 5))).toMatchObject({
      current: 1,
      restsLeft: 2,
    });
  });

  it('counts two entries on one day once', () => {
    expect.assertions(1);

    const entries = [
      makeEntry(monday),
      makeEntry(monday, { challengeId: 'c2', source: 'extra' }),
    ];

    expect(getStreak(entries, monday)).toMatchObject({
      current: 1,
      longest: 1,
      total: 1,
    });
  });

  it('ignores entries that are not done or were deleted', () => {
    expect.assertions(1);

    const entries = [
      makeEntry(monday, { status: 'active' }),
      makeEntry(addDays(monday, 1), { status: 'swapped' }),
      makeEntry(addDays(monday, 2), { deletedAt: 5 }),
      makeEntry(addDays(monday, 3)),
    ];

    expect(getStreak(entries, addDays(monday, 3))).toMatchObject({
      current: 1,
      total: 1,
    });
  });

  it('gives the same streak when the clock is set back two days', () => {
    expect.assertions(2);

    const entries = entriesFor(weekOffsets([0, 1, 2, 3, 4]));
    const real = getStreak(entries, addDays(monday, 4));
    const earlier = getStreak(entries, addDays(monday, 2));

    expect(earlier.current).toBe(real.current);
    expect([earlier.longest, earlier.total]).toStrictEqual([
      real.longest,
      real.total,
    ]);
  });

  it('counts a future day once and does not break the chain', () => {
    expect.assertions(1);

    const entries = [
      ...entriesFor(weekOffsets([0, 1, 2])),
      makeEntry(addDays(monday, 20)),
      makeEntry(addDays(monday, 20), { challengeId: 'c2' }),
    ];

    expect(getStreak(entries, addDays(monday, 2))).toMatchObject({
      current: 4,
      longest: 4,
      total: 4,
    });
  });

  it('counts only future days when nothing else is done', () => {
    expect.assertions(1);

    const entries = entriesFor([addDays(monday, 3)]);

    expect(getStreak(entries, monday)).toMatchObject({
      current: 1,
      longest: 1,
      total: 1,
    });
  });
});

describe('getRestDays', () => {
  it('has the two misses a week that were allowed, and no more', () => {
    const entries = entriesFor(weekOffsets([0]));

    expect([...getRestDays(entries, addDays(monday, 6))]).toStrictEqual(
      weekOffsets([1, 2]),
    );
  });

  it('counts again from the start of a new run', () => {
    const entries = entriesFor(weekOffsets([0, 4]));

    expect([...getRestDays(entries, addDays(monday, 6))]).toStrictEqual(
      weekOffsets([1, 2, 5]),
    );
  });

  it('leaves out today, which is not over', () => {
    const entries = entriesFor(weekOffsets([0]));

    expect([...getRestDays(entries, addDays(monday, 1))]).toStrictEqual([]);
  });
});
