import { describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { makeEntry } from '@/rules/testing';
import { getMemoryRows, type Row } from '../getMemoryRows';

/** A Monday. */
const today = '2026-12-28';

const makeDays = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    makeEntry(addDays(today, -index)),
  );

const getNames = (rows: Row[]) =>
  rows.map((row) => (row.type === 'week' ? `week ${row.week}` : row.entry.day));

const getDays = (rows: Row[]) =>
  getNames(rows).filter((name) => !name.startsWith('week'));

describe('getMemoryRows', () => {
  it('counts day 31 but does not show it on the free plan', () => {
    const { older, rows } = getMemoryRows({
      entries: makeDays(31),
      isPlus: false,
      today,
    });

    expect(older).toBe(1);
    expect(getDays(rows)).toHaveLength(30);
    expect(getDays(rows)).not.toContain(addDays(today, -30));
  });

  it('shows everything with Oddquest+', () => {
    const { older, rows } = getMemoryRows({
      entries: makeDays(31),
      isPlus: true,
      today,
    });

    expect(older).toBe(0);
    expect(getDays(rows)).toHaveLength(31);
  });

  it('starts each week with its name, newest first', () => {
    const { rows } = getMemoryRows({
      entries: makeDays(9),
      isPlus: false,
      today,
    });

    expect(getNames(rows)).toStrictEqual([
      'week 2026-12-28',
      '2026-12-28',
      'week 2026-12-21',
      '2026-12-27',
      '2026-12-26',
      '2026-12-25',
      '2026-12-24',
      '2026-12-23',
      '2026-12-22',
      '2026-12-21',
      'week 2026-12-14',
      '2026-12-20',
    ]);
  });

  it('has nothing to show at first', () => {
    expect(getMemoryRows({ entries: [], isPlus: false, today })).toStrictEqual({
      older: 0,
      rows: [],
    });
  });
});
