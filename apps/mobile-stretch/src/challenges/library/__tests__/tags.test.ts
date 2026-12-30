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

const getLevel = (category: Category, level: Comfort): Challenge[] =>
  challenges
    .filter((challenge) => challenge.category === category)
    .filter(({ comfort }) => comfort === level);

/** Every social one needs someone, so that says nothing there. */
const isOpen = ({
  category,
  exclusions,
  needs = [],
  seasons,
  trip,
}: Challenge): boolean =>
  exclusions.length === 0 &&
  needs.every((need) => category === 'social' && need === 'company') &&
  seasons === undefined &&
  trip === undefined;

const getAlone = (category: Category, level: Comfort): Challenge[] =>
  getLevel(category, level).filter(
    ({ arrival, exclusions, needs }) =>
      arrival === undefined && needs === undefined && exclusions.length === 0,
  );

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

      const open = getLevel(category, 1).filter((challenge) =>
        isOpen(challenge),
      );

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

  it.each(categories.filter((category) => category !== 'social'))(
    'has nine bold %s ones to do alone, at home and for free',
    (category) => {
      expect.assertions(1);

      expect(getAlone(category, 3).length).toBeGreaterThanOrEqual(9);
    },
  );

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
