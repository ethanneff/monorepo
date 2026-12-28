import { describe, expect, it } from '@jest/globals';
import { makeEntry } from '@/rules/testing';
import { getReward } from '../getReward';

const today = '2026-12-29';

const make = (day: string, index: number, longer: 1 | 4 | 5 = 4) =>
  makeEntry(day, {
    challengeId: `social-00${index}`,
    longer,
    note: 'A note',
  });

describe('getReward', () => {
  it('says what one challenge changed', () => {
    const entries = [make('2026-12-28', 1), make(today, 2, 5)];

    expect(getReward(entries, entries[1], today)).toStrictEqual({
      category: 'social',
      isNewLevel: false,
      level: 1,
      meter: 90,
      newDays: 2,
      points: 20,
      previousMeter: 80,
      restsLeft: 2,
      streak: 2,
      toNextLevel: 10,
    });
  });

  it('says nothing moved the meter without an answer', () => {
    const entries = [make('2026-12-28', 1), makeEntry(today)];

    expect(getReward(entries, entries[1], today)).toMatchObject({
      meter: 80,
      newDays: 2,
      previousMeter: undefined,
    });
  });

  it('notices a new level of its own category', () => {
    const entries = [
      make('2026-12-26', 1),
      make('2026-12-27', 3),
      make('2026-12-28', 4),
    ];

    expect(getReward(entries, entries[2], '2026-12-28')).toMatchObject({
      isNewLevel: true,
      level: 2,
      toNextLevel: 90,
    });
  });

  it('works for a challenge the app no longer knows', () => {
    const entry = makeEntry(today);

    expect(getReward([entry], entry, today)).toMatchObject({
      category: undefined,
      points: 10,
      streak: 1,
    });
  });
});
