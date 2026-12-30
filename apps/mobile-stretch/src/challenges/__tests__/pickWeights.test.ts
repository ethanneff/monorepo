import { describe, expect, it, jest } from '@jest/globals';
import { type Category, type Rating } from '@/types';
import { makeEntry } from '../../rules/testing';
import { getWeights } from '../pickWeights';
import { type Choices } from '../types';

jest.mock('../library', () => jest.requireActual('../testing'));

const choices: Choices = { comfort: 2, exclusions: [], interests: [] };

const isLiked = (answers: Partial<Record<Category, Rating[]>>): boolean => {
  const history = Object.entries(answers).flatMap(([category, ratings]) =>
    ratings.map((longer, index) =>
      makeEntry(`2026-12-0${index + 1}`, {
        challengeId: `${category}-plain-1-${index}`,
        longer,
      }),
    ),
  );

  return getWeights(choices, history, '2026-12-10').isLiked('mindful');
};

describe('a kind that felt longer', () => {
  it('needs a clear lead, as on day 14', () => {
    expect(isLiked({ mindful: [5, 4, 5], social: [3, 3, 3] })).toBe(true);
    expect(isLiked({ mindful: [2, 2, 4, 4, 2], social: [2, 3, 3] })).toBe(
      false,
    );
    expect(isLiked({ mindful: [5], social: [3, 3, 3] })).toBe(false);
  });
});
