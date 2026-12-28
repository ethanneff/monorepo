import { describe, expect, it } from '@jest/globals';
import { type Recap } from '@/types';
import {
  describeCategories,
  describeDays,
  describeKinds,
  getHeadline,
} from '../describeWeek';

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
      /^3\ssocial, 1\screative$/v,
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
        { day: '2026-12-21' },
        { category: 'social', day: '2026-12-22', length: 4 },
      ]),
    ).toBe('Monday, nothing new. Tuesday felt a bit longer.');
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
