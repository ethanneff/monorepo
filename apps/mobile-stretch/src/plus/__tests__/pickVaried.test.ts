import { describe, expect, it } from '@jest/globals';
import { pickVaried } from '../pickVaried';

const input = {
  choices: {
    comfort: 2 as const,
    exclusions: [],
    interests: ['mindful' as const, 'social' as const],
  },
  entries: [],
  today: '2026-12-28',
};

const getKinds = (picks: { category: string }[]) =>
  picks.map(({ category }) => category);

describe('pickVaried', () => {
  it('gives three kinds, starting with what someone likes', () => {
    const kinds = getKinds(pickVaried(input));

    expect(kinds.slice(0, 2)).toStrictEqual(['mindful', 'social']);
    expect(new Set(kinds).size).toBe(3);
  });

  it('keeps to one kind when it was chosen', () => {
    const picks = pickVaried({ ...input, category: 'creative' });

    expect(getKinds(picks)).toStrictEqual(['creative', 'creative', 'creative']);
  });

  it('keeps to the time someone has', () => {
    const picks = pickVaried({ ...input, minutes: 3 });

    expect(picks).toHaveLength(3);
    expect(picks.every(({ minutes }) => minutes <= 3)).toBe(true);
  });
});
