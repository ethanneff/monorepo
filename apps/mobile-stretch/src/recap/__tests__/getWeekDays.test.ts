import { describe, expect, it } from '@jest/globals';
import { makeEntry } from '@/rules/testing';
import { getWeek } from '@/today/getWeek';
import { getWeekDays } from '../getWeekDays';

const monday = '2026-12-21';

const getLengths = (days: { length?: number }[]) =>
  days.slice(0, 3).map(({ length }) => length);

describe('getWeekDays', () => {
  it('gives a day without an answer the middle, as Today does', () => {
    const entries = [
      makeEntry(monday),
      makeEntry('2026-12-22', { longer: 1 }),
      makeEntry('2026-12-23', { deletedAt: 1, longer: 5 }),
    ];

    expect(getLengths(getWeekDays(entries, monday))).toStrictEqual([
      3,
      1,
      undefined,
    ]);
    expect(getLengths(getWeek(entries, '2026-12-27'))).toStrictEqual([
      3,
      1,
      undefined,
    ]);
  });
});
