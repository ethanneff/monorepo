import { describe, expect, it } from '@jest/globals';
import { makeEntry } from '@/rules/testing';
import { getMonth, getWeek } from '../getWeek';

// A Thursday.
const today = '2026-12-31';

describe('getWeek', () => {
  it('goes from Monday to Sunday and says what each day was', () => {
    const entries = [
      makeEntry('2026-12-21'),
      makeEntry('2026-12-28', { longer: 5 }),
      makeEntry('2026-12-30'),
    ];

    expect(getWeek(entries, today)).toStrictEqual([
      { day: '2026-12-28', length: 5, state: 'done' },
      { day: '2026-12-29', state: 'rest' },
      { day: '2026-12-30', length: 3, state: 'done' },
      { day: '2026-12-31', state: 'today' },
      { day: '2027-01-01', state: 'ahead' },
      { day: '2027-01-02', state: 'ahead' },
      { day: '2027-01-03', state: 'ahead' },
    ]);
  });

  it('takes the longest answer of a day, and shows today as done', () => {
    const entries = [
      makeEntry(today, { longer: 2 }),
      makeEntry(today, { id: 'extra', longer: 4 }),
    ];

    expect(getWeek(entries, today)[3]).toStrictEqual({
      day: today,
      length: 4,
      state: 'done',
    });
  });

  it('calls no day before the first one a rest day', () => {
    const entries = [makeEntry('2026-12-30')];

    expect(
      getWeek(entries, today)
        .slice(0, 3)
        .map(({ state }) => state),
    ).toStrictEqual(['before', 'before', 'done']);
  });
});

describe('getMonth', () => {
  it('starts in the week of the first day, at most five weeks back', () => {
    const recent = getMonth([makeEntry('2026-12-16')], today);
    const old = getMonth([makeEntry('2026-06-01')], today);

    expect(recent.map(([monday]) => monday.day)).toStrictEqual([
      '2026-12-14',
      '2026-12-21',
      '2026-12-28',
    ]);
    expect(old).toHaveLength(5);
  });
});
