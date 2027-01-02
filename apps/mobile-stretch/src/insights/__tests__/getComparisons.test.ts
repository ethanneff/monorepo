import { describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { makeEntry } from '@/rules/testing';
import { type Entry, type Rating } from '@/types';
import { getComparisons } from '../getComparisons';

/** Eight weeks from a Monday, rated by the day of the week. */
const rateWeeks = (getRating: (weekday: number) => Rating): Entry[] =>
  Array.from({ length: 56 }, (_, index) =>
    makeEntry(addDays('2026-11-02', index), {
      challengeId: 'gone',
      longer: getRating(index % 7),
    }),
  );

const findWeekend = (entries: Entry[]) =>
  getComparisons(entries).find(({ id }) => id === 'weekend');

const longWeekends: Rating[] = [3, 3, 3, 3, 3, 5, 5];
const alike: Rating[] = [4, 3, 4, 3, 4, 3, 4];

const makeSix = (challengeId: string, longer: Rating, note?: string): Entry[] =>
  Array.from({ length: 6 }, (_, index) =>
    makeEntry(addDays('2026-11-02', index), { challengeId, longer, note }),
  );

describe('getComparisons', () => {
  it('finds a difference that is there, with the longer side first', () => {
    const entries = rateWeeks((weekday) => longWeekends[weekday]);

    expect(findWeekend(entries)).toStrictEqual({
      id: 'weekend',
      isClear: true,
      sides: [
        { average: 5, count: 16, isNamed: true },
        { average: 3, count: 40, isNamed: false },
      ],
    });
  });

  it('claims none where the days are alike', () => {
    const entries = rateWeeks((weekday) => alike[weekday]);

    expect(findWeekend(entries)?.isClear).toBe(false);
  });

  it('compares nothing with a handful on one side', () => {
    const entries = rateWeeks(() => 4).slice(0, 14);

    expect(findWeekend(entries)).toBeUndefined();
  });

  it('seldom finds a difference in answers that are pure chance', () => {
    const wrong = Array.from({ length: 200 }, (_, person) =>
      rateWeeks(() => 3).map((entry, index) => {
        const chance = Math.sin(person * 997 + index * 131) * 10_000;

        return {
          ...entry,
          longer: (Math.floor((chance - Math.floor(chance)) * 5) + 1) as Rating,
        };
      }),
    ).filter((entries) => findWeekend(entries)?.isClear);

    expect(wrong.length).toBeLessThan(10);
  });

  it('knows bolder, longer, and noted days apart', () => {
    // A gentle one of a few minutes, and a bold one of fifteen.
    const ids = getComparisons([
      ...makeSix('social-001', 2),
      ...makeSix('social-099', 5, 'She said yes.'),
    ]).map(({ id, sides }) => [id, sides[0].isNamed]);

    expect(ids).toContainEqual(['bolder', true]);
    expect(ids).toContainEqual(['note', true]);
  });
});
