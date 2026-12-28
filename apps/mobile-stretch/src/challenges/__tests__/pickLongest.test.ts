import { describe, expect, it, jest } from '@jest/globals';
import { type Category, type Entry, type Rating } from '@/types';
import { makeEntry } from '../../rules/testing';
import { getLongestCategory } from '../pickLongest';

jest.mock('../library', () => jest.requireActual('../testing'));

const rate = (answers: Partial<Record<Category, Rating[]>>): Entry[] =>
  Object.entries(answers).flatMap(([category, ratings]) =>
    ratings.map((longer, index) =>
      makeEntry(`2026-10-0${index + 1}`, {
        challengeId: `${category}-plain-1-${index}`,
        longer,
      }),
    ),
  );

describe('getLongestCategory', () => {
  it.each<[string, Parameters<typeof rate>[0], Category | undefined]>([
    ['a clear lead', { mindful: [3, 3, 3], social: [5, 4, 5] }, 'social'],
    ['nothing', {}, undefined],
    ['one category', { social: [5, 5, 5] }, undefined],
    ['two answers', { mindful: [2, 2, 2], social: [5, 5] }, undefined],
    ['a tie', { mindful: [4, 4, 4], social: [4, 4, 4] }, undefined],
    [
      'a small lead from few answers',
      { mindful: [4, 4, 3], social: [4, 4, 5] },
      undefined,
    ],
    [
      'the same small lead from more answers',
      {
        mindful: [4, 4, 3, 4, 4, 3],
        social: [4, 4, 5, 4, 4, 5],
      },
      'social',
    ],
    [
      'a second one close behind',
      { creative: [5, 4, 5], mindful: [1, 1, 1], social: [5, 5, 5] },
      undefined,
    ],
  ])('with %s', (_name, answers, expected) => {
    expect.assertions(1);

    expect(getLongestCategory(rate(answers))).toBe(expected);
  });

  it('skips days without an answer and challenges that are gone', () => {
    expect.assertions(1);

    const entries = [
      ...rate({ mindful: [2, 2, 2], social: [5, 5] }),
      makeEntry('2026-10-09', { challengeId: 'social-plain-1-5' }),
      makeEntry('2026-10-10', { challengeId: 'gone', longer: 5 }),
    ];

    expect(getLongestCategory(entries)).toBeUndefined();
  });
});
