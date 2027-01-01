import { describe, expect, it } from '@jest/globals';
import { addDays, getDay, getWeekStart } from '../days';

const utcDay = (time: number): string =>
  new Date(time).toISOString().slice(0, 10);

describe('days', () => {
  it('writes the local calendar day', () => {
    expect.assertions(2);

    expect(getDay(new Date(2026, 11, 27, 0, 5).getTime())).toBe('2026-12-27');
    expect(getDay(new Date(2026, 11, 27, 23, 55).getTime())).toBe('2026-12-27');
  });

  it('adds and subtracts days across month and year ends', () => {
    expect.assertions(4);

    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-12-27', 0)).toBe('2026-12-27');
  });

  it('moves one day at a time across both daylight saving changes', () => {
    expect.assertions(2);

    const days: string[] = [];
    let day = '2026-03-01';

    for (let index = 0; index < 300; index += 1) {
      days.push(day);
      day = addDays(day, 1);
    }

    const expected = days.map((_, index) =>
      utcDay(Date.UTC(2026, 2, 1 + index)),
    );

    expect(days).toStrictEqual(expected);
    expect(days).toStrictEqual(
      expect.arrayContaining(['2026-03-08', '2026-03-09', '2026-11-01']),
    );
  });

  it('names the day for a time on a daylight saving change', () => {
    expect.assertions(3);

    expect(getDay(new Date(2026, 2, 8, 12).getTime())).toBe('2026-03-08');
    expect(getDay(new Date(2026, 2, 8, 23, 59).getTime())).toBe('2026-03-08');
    expect(getDay(new Date(2026, 10, 1, 23, 59).getTime())).toBe('2026-11-01');
  });

  it('finds the Monday of a week', () => {
    expect.assertions(3);

    expect(getWeekStart('2026-12-27')).toBe('2026-12-21');
    expect(getWeekStart('2026-12-21')).toBe('2026-12-21');
    expect(getWeekStart('2027-01-01')).toBe('2026-12-28');
  });
});
