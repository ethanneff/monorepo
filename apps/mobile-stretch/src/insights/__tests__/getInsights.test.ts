import { describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { getLongestCategory } from '@/challenges/pickLongest';
import { makeEntry } from '@/rules/testing';
import { type Category, type Entry, type Rating } from '@/types';
import { getInsights } from '../getInsights';

/** A Monday. */
const today = '2026-12-28';

const rate = (
  category: Category,
  ratings: (Rating | undefined)[],
  daysAgo = 0,
): Entry[] =>
  ratings.map((longer, index) =>
    makeEntry(addDays(today, -daysAgo - index), {
      challengeId: `${category}-001`,
      longer,
    }),
  );

const read = (entries: Entry[]) => getInsights({ entries, today });

describe('getInsights', () => {
  it('ranks categories by how long their days felt', () => {
    const { categories } = read([
      ...rate('social', [5, 4, undefined]),
      ...rate('creative', [2, 3]),
    ]);

    expect(categories).toStrictEqual([
      { average: 4.5, category: 'social', count: 2 },
      { average: 2.5, category: 'creative', count: 2 },
    ]);
  });

  it('names a longest category only when there is enough to go on', () => {
    const social = rate('social', [5, 4, 5]);

    expect(read(social).longest).toBeUndefined();
    expect(
      read([...social, ...rate('creative', [2, 3])]).longest,
    ).toBeUndefined();
    expect(
      read([...social, ...rate('creative', [2, 3, 2])]).longest?.category,
    ).toBe('social');
  });

  it('names no longest category when the lead could be chance', () => {
    const insights = read([
      ...rate('social', [4, 4, 4, 5]),
      ...rate('creative', [4, 4, 4]),
    ]);

    expect(insights.comparable).toHaveLength(2);
    expect(insights.longest).toBeUndefined();
  });

  it('names one only where Today does too', () => {
    // A lead of 0.4 over three answers each is too little.
    const entries = [
      ...rate('social', [5, 4, 4]),
      ...rate('creative', [4, 4, 4]),
    ];

    expect(read(entries).longest?.category).toBe(getLongestCategory(entries));
    expect(read(entries).longest).toBeUndefined();
  });

  it('gives each week an average, newest first, and keeps the empty ones', () => {
    const { weeks } = read([
      ...rate('social', [4]),
      ...rate('social', [2, 3], 13),
    ]);

    expect(weeks).toStrictEqual([
      { average: 4, count: 1, start: '2026-12-28' },
      { average: undefined, count: 0, start: '2026-12-21' },
      { average: 2.5, count: 2, start: '2026-12-14' },
    ]);
  });

  it('stops at eight weeks and twelve months', () => {
    const { months, weeks } = read(
      Array.from({ length: 60 }, (_, index) =>
        rate('social', [4], index * 7),
      ).flat(),
    );

    expect(weeks).toHaveLength(8);
    expect(months).toHaveLength(12);
  });

  it('gives each month an average', () => {
    const { months } = read([
      ...rate('social', [4]),
      ...rate('social', [2], 40),
    ]);

    expect(months).toStrictEqual([
      { average: 4, count: 1, start: '2026-12-01' },
      { average: 2, count: 1, start: '2026-11-01' },
    ]);
  });

  it('has nothing to say without an answer', () => {
    expect(read(rate('social', [undefined]))).toStrictEqual({
      answers: 0,
      categories: [],
      comparable: [],
      comparisons: [],
      isApart: false,
      longest: undefined,
      months: [],
      trend: undefined,
      weeks: [],
    });
  });

  it('says that two kinds are apart when none leads alone', () => {
    const { isApart, longest } = read([
      ...rate('social', [5, 5, 5, 4, 5]),
      ...rate('creative', [5, 5, 4, 5, 5]),
      ...rate('mindful', [2, 1, 2, 2, 1]),
    ]);

    expect(longest).toBeUndefined();
    expect(isApart).toBe(true);
  });

  it('says that the last four weeks felt longer only when they did', () => {
    const now = rate('social', [4, 5, 4, 5, 4, 5]);

    expect(
      read([...now, ...rate('social', [2, 1, 2, 2, 1, 2], 30)]).trend?.isClear,
    ).toBe(true);
    expect(
      read([...now, ...rate('social', [4, 4, 5, 4, 5, 4], 30)]).trend?.isClear,
    ).toBe(false);
    expect(read([...now, ...rate('social', [1], 30)]).trend).toBeUndefined();
  });
});
