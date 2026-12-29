import { describe, expect, it } from '@jest/globals';
import { type Recap } from '@/types';
import {
  describeCategories,
  describeDays,
  describeKinds,
  explainBars,
  getHeadline,
} from '../describeWeek';
import { type WeekDay } from '../getWeekDays';

const counts = (changes: Partial<Recap['categories']>) => ({
  adventurous: 0,
  creative: 0,
  mindful: 0,
  reflective: 0,
  social: 0,
  ...changes,
});

describe('a week in words', () => {
  it('counts each kind, most first', () => {
    expect(describeCategories(counts({ creative: 1, social: 3 }))).toMatch(
      /^3\ssocial, 1\screative$/u,
    );
  });

  it.each([
    [{ social: 1 }, 'A social week'],
    [{ adventurous: 2, social: 1 }, 'An adventurous and social week'],
    [
      { creative: 3, mindful: 2, social: 1 },
      'A creative, mindful, and social week',
    ],
  ])('names its kinds: %j', (changes, text) => {
    expect(describeKinds(counts(changes))).toBe(text);
  });

  it('reads the bars out', () => {
    expect(
      describeDays([
        { day: '2026-12-21', isDone: false },
        { category: 'social', day: '2026-12-22', felt: 4, isDone: true },
        { category: 'social', day: '2026-12-23', isDone: true },
      ]),
    ).toBe(
      'Monday, nothing new. Tuesday felt a bit longer. Wednesday, done, with no answer.',
    );
  });

  it('explains only the bars there are', () => {
    const answered: WeekDay = { day: '2026-12-21', felt: 4, isDone: true };
    const silent: WeekDay = { day: '2026-12-22', isDone: true };
    const empty: WeekDay = { day: '2026-12-23', isDone: false };

    expect(explainBars([answered, empty])).toBe(
      'The taller the day, the longer it felt',
    );
    expect(explainBars([answered, silent])).toMatch(/without an answer$/u);
    expect(explainBars([silent, empty])).toBeUndefined();
  });

  it.each([
    [1, 'Last week', 'I did something new on 1 day last week'],
    [5, 'This week', 'I did something new on 5 days this week'],
    [7, 'Last week', 'I did something new every day last week'],
    [5, 'That week', 'I did something new on 5 days in one week'],
    [7, 'That week', 'I did something new every day for a week'],
  ])('tells a stranger about %i days, %s', (days, name, headline) => {
    expect(getHeadline(days, name)).toBe(headline);
  });
});
