import { describe, expect, it } from '@jest/globals';
import { type Category, type Comfort } from '@/types';
import { challenges } from '..';
import { type Challenge } from '../../types';

const categories: Category[] = [
  'adventurous',
  'creative',
  'mindful',
  'reflective',
  'social',
];

const asksForNothing = {
  exclusions: [],
  needs: undefined,
  seasons: undefined,
  trip: undefined,
};

const getLevel = (category: Category, level: Comfort): Challenge[] =>
  challenges
    .filter((challenge) => challenge.category === category)
    .filter(({ comfort }) => comfort === level);

describe('library tags', () => {
  it.each(categories)('spreads %s over the three levels', (category) => {
    expect.assertions(3);

    expect(getLevel(category, 1).length).toBeGreaterThanOrEqual(38);
    expect(getLevel(category, 2).length).toBeGreaterThanOrEqual(25);
    expect(getLevel(category, 3).length).toBeGreaterThanOrEqual(24);
  });

  it.each(categories)(
    'has 28 gentle %s ones that ask for nothing',
    (category) => {
      expect.assertions(1);

      const open = getLevel(category, 1)
        .map(({ exclusions, needs, seasons, trip }) =>
          JSON.stringify({ exclusions, needs, seasons, trip }),
        )
        .filter((asks) => asks === JSON.stringify(asksForNothing));

      expect(open.length).toBeGreaterThanOrEqual(28);
    },
  );

  it('counts every trip as going out', () => {
    expect.assertions(1);

    const trips = challenges.filter(({ trip }) => trip);

    expect(
      trips.filter(({ exclusions }) => !exclusions.includes('goingOut')),
    ).toStrictEqual([]);
  });

  it('says that company is needed in one place', () => {
    expect.assertions(1);

    expect(
      challenges.filter(({ exclusions }) => exclusions.includes('company')),
    ).toStrictEqual([]);
  });

  it('gives every physical one an easier version', () => {
    expect.assertions(1);

    const physical = challenges.filter(({ exclusions }) =>
      exclusions.includes('physical'),
    );

    expect(physical.filter(({ easier }) => !easier)).toStrictEqual([]);
  });

  it.each(categories)(
    'starts %s with one that takes a minute and suits everyone',
    (category) => {
      expect.assertions(1);

      expect(
        challenges.find((challenge) => challenge.category === category),
      ).toStrictEqual(
        expect.objectContaining({ comfort: 1, exclusions: [], minutes: 1 }),
      );
    },
  );
});
