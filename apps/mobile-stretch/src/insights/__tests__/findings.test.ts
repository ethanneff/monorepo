import { describe, expect, it } from '@jest/globals';
import {
  describeAll,
  describeEven,
  describeMonths,
  describeTrend,
} from '../findings';
import { type Comparison } from '../getComparisons';
import { type Insights } from '../getInsights';

const social = { average: 4.6, category: 'social', count: 9 } as const;
const mindful = { average: 2.1, category: 'mindful', count: 8 } as const;

const weekend: Comparison = {
  id: 'weekend',
  isClear: true,
  sides: [
    { average: 4.4, count: 16, isNamed: true },
    { average: 3.1, count: 40, isNamed: false },
  ],
};

const make = (changes: Partial<Insights> = {}): Insights => ({
  answers: 17,
  categories: [social, mindful],
  comparable: [social, mindful],
  comparisons: [],
  isApart: false,
  longest: undefined,
  months: [],
  trend: undefined,
  weeks: [],
  ...changes,
});

describe('findings', () => {
  it('says the surest thing first', () => {
    const input = { comparisons: [weekend], isApart: true };

    expect(describeAll(make({ ...input, longest: social })).title).toBe(
      'Social days feel longest to you',
    );
    expect(describeAll(make(input))).toStrictEqual({
      detail: '4.6 of 5 on average, beside 2.1.',
      title: 'Social days felt longer than mindful ones',
    });
    expect(describeAll(make({ comparisons: [weekend] }))).toStrictEqual({
      detail: '4.4 of 5 on average, beside 3.1.',
      title: 'Weekends felt longer',
    });
  });

  it('says so when there is no difference', () => {
    expect(
      describeAll(make({ comparisons: [{ ...weekend, isClear: false }] }))
        .title,
    ).toBe('No kind of day is far ahead for you');
    expect(describeEven([{ ...weekend, isClear: false }])).toBe(
      'About as long either way so far: weekdays and weekends.',
    );
    expect(describeEven([weekend])).toBeUndefined();
  });

  it('says it in honest words whichever way the weeks went', () => {
    const say = (before: number, now: number, isClear = true) =>
      describeTrend({ trend: { before, isClear, now } });

    expect(say(3.2, 4.1)).toMatch(/felt longer .* 4\.1 of 5, after 3\.2\.$/u);
    expect(say(4.1, 3.2)).toMatch(/felt shorter/u);
    expect(say(3.2, 3.4, false)).toMatch(/about as long/u);
    expect(describeTrend({ trend: undefined })).toBeUndefined();
  });

  it('gives the months in one line', () => {
    const period = { count: 3, start: '2026-12-01' };

    expect(
      describeMonths([
        { ...period, average: 3.61 },
        { ...period, average: undefined },
        { ...period, average: 4 },
      ]),
    ).toBe('From 3.6 to 4.0 of 5 on average.');
  });
});
