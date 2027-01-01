import { describe, expect, it } from '@jest/globals';
import { makeEntry } from '@/rules/testing';
import { describeDays } from '../describeDays';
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
      { day: '2026-12-28', felt: 5, length: 5, state: 'done' },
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
      felt: 4,
      length: 4,
      state: 'done',
    });
  });

  it('calls only the two days a week that are allowed a rest day', () => {
    const entries = [makeEntry('2026-12-28')];

    expect(
      getWeek(entries, '2027-01-02')
        .slice(1, 5)
        .map(({ state }) => state),
    ).toStrictEqual(['rest', 'rest', 'missed', 'missed']);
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
  it('starts in the week of the first day, at most six weeks back', () => {
    const recent = getMonth([makeEntry('2026-12-16')], today);
    const old = getMonth([makeEntry('2026-06-01')], today);

    expect(recent.map(([monday]) => monday.day)).toStrictEqual([
      '2026-12-14',
      '2026-12-21',
      '2026-12-28',
    ]);
    expect(old).toHaveLength(6);
  });

  it('holds every day of a month that began on a Sunday', () => {
    const weeks = getMonth([makeEntry('2026-11-29')], '2026-12-28');

    expect(weeks.flat().filter(({ state }) => state === 'done')).toHaveLength(
      1,
    );
  });
});

describe('describeDays', () => {
  it('says how long each day felt, and nothing nobody said', () => {
    const entries = [
      makeEntry('2026-12-28', { longer: 5 }),
      makeEntry('2026-12-29'),
      makeEntry('2026-12-30', { longer: 1 }),
    ];

    expect(describeDays(getWeek(entries, today))).toBe(
      'Monday felt much longer. Tuesday, finished. Wednesday flew by. Thursday, today, still open.',
    );
  });

  it('leaves yesterday open while it can be saved', () => {
    const entries = [
      makeEntry('2026-12-28', { longer: 3 }),
      makeEntry('2026-12-30', { status: 'active' }),
    ];

    expect(describeDays(getWeek(entries, today))).toBe(
      'Monday felt as long as usual. Tuesday, rest day. Wednesday, still open. Thursday, today, still open.',
    );
  });

  it('tells a rest day from a day without anything new', () => {
    const entries = [makeEntry('2026-12-28', { longer: 3 })];

    expect(describeDays(getWeek(entries, '2027-01-01'))).toBe(
      'Monday felt as long as usual. Tuesday, rest day. Wednesday, rest day. Thursday, nothing new. Friday, today, still open.',
    );
  });
});
