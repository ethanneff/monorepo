import { describe, expect, it } from '@jest/globals';
import {
  type Category,
  type Comfort,
  type Entry,
  type Exclusion,
} from '@/types';
import { addDays } from '../../rules/days';
import { makeEntry } from '../../rules/testing';
import { challenges, getChallenge } from '../library';
import { pickDaily } from '../pick';
import { type Challenge, type Choices } from '../types';
import { validate } from '../validate';

const categories: Category[] = [
  'adventurous',
  'creative',
  'mindful',
  'reflective',
  'social',
];
const levels: Comfort[] = [1, 2, 3];
const tags: Exclusion[] = [
  'company',
  'goingOut',
  'physical',
  'spending',
  'strangers',
];
const combinations: Choices[] = levels.flatMap((comfort) =>
  Array.from({ length: 2 ** tags.length }, (_, index) => ({
    comfort,
    exclusions: tags.filter(
      (_tag, position) => Math.floor(index / 2 ** position) % 2 === 1,
    ),
    interests: [],
  })),
);
const narrowPool = challenges.filter(
  ({ comfort, exclusions, needs, seasons }) =>
    comfort === 1 &&
    exclusions.length === 0 &&
    needs === undefined &&
    seasons === undefined,
);
const start = '2026-12-27';
const days = Array.from({ length: 365 }, (_, index) => addDays(start, index));

const live = (choices: Choices): Challenge[] => {
  const entries: Entry[] = [];

  return days.map((today) => {
    const pick = pickDaily({ choices, entries, seed: 'person', today });

    entries.push(makeEntry(today, { challengeId: pick.id }));

    return pick;
  });
};

const getProblems = (choices: Choices): string[] => {
  const lastSeen = new Map<string, number>();

  return live(choices).flatMap((pick, index) => {
    const last = lastSeen.get(pick.id) ?? -Infinity;
    const isUnfit =
      pick.comfort > choices.comfort ||
      pick.exclusions.some((tag) => choices.exclusions.includes(tag)) ||
      pick.needs?.some(
        (need) => need !== 'company' || choices.exclusions.includes(need),
      );
    const label = `comfort ${choices.comfort}, without ${choices.exclusions.join(' ')}, ${days[index]}: ${pick.id}`;

    lastSeen.set(pick.id, index);

    return [
      ...(isUnfit ? [`${label} breaks a choice`] : []),
      ...(index - last <= 90 ? [`${label} repeats`] : []),
    ];
  });
};

describe('library', () => {
  it('has no problems', () => {
    expect.assertions(1);

    expect(validate(challenges)).toStrictEqual([]);
  });

  it.each(categories)('has 100 %s challenges', (category) => {
    expect.assertions(1);

    expect(
      challenges.filter((challenge) => challenge.category === category),
    ).toHaveLength(100);
  });

  it('finds a challenge by id', () => {
    expect.assertions(2);

    expect(getChallenge(challenges[42].id)).toBe(challenges[42]);
    expect(getChallenge('gone')).toBeUndefined();
  });

  it('leaves at least 90 all year for the narrowest choices', () => {
    expect.assertions(1);

    expect(narrowPool.length).toBeGreaterThanOrEqual(90);
  });

  it('gives a year of fitting, fresh days for all 96 choices', () => {
    expect.assertions(2);

    expect(combinations).toHaveLength(96);
    expect(
      combinations.flatMap((choices) => getProblems(choices)),
    ).toStrictEqual([]);
  });
});
