import { describe, expect, it } from '@jest/globals';
import { type Exclusion } from '@/types';
import { findJourney, getJourney, type Journey, journeys } from '../journeys';
import { challenges, getChallenge } from '../library';
import { isPossible } from '../pickPool';
import { type Challenge } from '../types';

const getDays = (id: string): Challenge[] =>
  (getJourney(id)?.days ?? []).flatMap((day) => getChallenge(day) ?? []);

const getAverageComfort = (days: Challenge[]): number =>
  days.reduce((total, { comfort }) => total + comfort, 0) / days.length;

const find = (ids: string[] = []): Challenge[] =>
  ids.flatMap((id) => getChallenge(id) ?? []);

/** Free, without a special trip, and in need of nothing a day may not have. */
const suitsAnyDay = ({
  arrival,
  cost,
  exclusions,
  needs = [],
  seasons,
  trip,
}: Challenge): boolean =>
  cost === 'free' &&
  !exclusions.includes('goingOut') &&
  needs.every((need) => need === 'company') &&
  [arrival, seasons, trip].every((limit) => limit === undefined);

const getAlone = (id: string): Challenge[] => find(getJourney(id)?.alone?.days);

const getSpares = (id: string): string[] => getJourney(id)?.spares ?? [];

const suitsAnyoneAlone = (challenge: Challenge): boolean =>
  suitsAnyDay(challenge) && challenge.needs === undefined;

/** All that a journey has of its own, each counted once within it. */
const getOwn = ({ alone, days, spares }: Journey): string[] => [
  ...new Set([...days, ...(alone?.days ?? [])]),
  ...spares,
];

describe('journeys', () => {
  it('has the three journeys', () => {
    expect.assertions(1);

    expect(journeys.map(({ id, title }) => [id, title])).toStrictEqual([
      ['courage', '30 Days of Courage'],
      ['noticing', '30 Days of Noticing'],
      ['play', '30 Days of Play'],
    ]);
  });

  it('finds a journey by id', () => {
    expect.assertions(2);

    expect(getJourney('play')).toBe(journeys[2]);
    expect(getJourney('gone')).toBeUndefined();
  });

  it('never uses one challenge in two journeys', () => {
    expect.assertions(1);

    expect(new Set(journeys.flatMap(({ days }) => days)).size).toBe(90);
  });

  it('asks for a little courage from the free days on', () => {
    expect.assertions(1);

    const gentle = getDays('courage')
      .slice(0, 10)
      .filter(({ comfort }) => comfort === 1);

    // A gentle day still reaches out to someone.
    expect(new Set(gentle.map(({ category }) => category))).toStrictEqual(
      new Set(['social']),
    );
  });

  it('shares nothing between two journeys, also what fits them', () => {
    expect.assertions(1);

    const all = journeys.flatMap((journey) => getOwn(journey));

    expect(all.filter((id, index) => all.indexOf(id) !== index)).toStrictEqual(
      [],
    );
  });

  it('finds the journey that a challenge is a day of', () => {
    expect.assertions(3);

    expect(findJourney('creative-015')?.id).toBe('play');
    expect(findJourney('creative-050')?.id).toBe('play');
    expect(findJourney('social-001')).toBeUndefined();
  });

  it('has a courage for someone alone that is never gentle', () => {
    expect.assertions(1);

    expect(
      find(journeys[0].alone?.days).filter(({ comfort }) => comfort === 1),
    ).toStrictEqual([]);
  });

  describe.each(journeys.map(({ id }) => id))('%s', (id) => {
    const days = getDays(id);

    it('has 30 different days that all exist', () => {
      expect.assertions(2);

      expect(days).toHaveLength(30);
      expect(new Set(getJourney(id)?.days).size).toBe(30);
    });

    it('has 30 days for someone alone that suit any day, and climb', () => {
      expect.assertions(5);

      const alone = getAlone(id);

      expect(new Set(alone).size).toBe(30);
      expect(
        alone.slice(0, -1).filter((challenge) => !suitsAnyoneAlone(challenge)),
      ).toStrictEqual([]);
      expect(getAverageComfort(alone.slice(0, 10))).toBeLessThan(
        getAverageComfort(alone.slice(-10)),
      );
      expect(alone.at(-1)?.arrival).toBe(id);
      expect(
        alone.filter(
          ({ category }, index) => category === alone.at(index + 1)?.category,
        ).length,
      ).toBeLessThanOrEqual(5);
    });

    it('has others that fit it, at any time and for free', () => {
      expect.assertions(2);

      const spares = getSpares(id);
      const found = find(spares);

      expect(found).toHaveLength(spares.length);
      expect(
        found.filter((challenge) => !suitsAnyDay(challenge)),
      ).toStrictEqual([]);
    });

    it('works at any time of year', () => {
      expect.assertions(1);

      expect(days.filter(({ seasons }) => seasons !== undefined)).toStrictEqual(
        [],
      );
    });

    it('asks for nothing a day may not have, and no special trip', () => {
      expect.assertions(2);

      // Someone who leaves out needing others gets another day instead.
      expect(
        days
          .flatMap(({ needs = [] }) => needs)
          .filter((need) => need !== 'company'),
      ).toStrictEqual([]);
      expect(new Set(days.map(({ trip }) => trip))).toStrictEqual(
        new Set([undefined]),
      );
    });

    it('ends with one of four endings, two of which need nobody', () => {
      expect.assertions(5);

      const endings = challenges.filter(({ arrival }) => arrival === id);
      const getPossible = (exclusions: Exclusion[]): Challenge[] =>
        endings.filter((ending) =>
          isPossible(ending, {
            exclusions: [
              'goingOut',
              'physical',
              'spending',
              'strangers',
              ...exclusions,
            ],
            hard: ['hearing', 'moving', 'seeing', 'standing'],
          }),
        );

      expect(endings).toHaveLength(4);
      expect(endings.map((ending) => ending.id)).toContain(days.at(-1)?.id);
      expect(days.filter(({ arrival }) => arrival !== undefined)).toHaveLength(
        1,
      );
      expect(getPossible([])).toStrictEqual(endings);
      expect(getPossible(['company'])).toHaveLength(2);
    });

    it('climbs from gentle to bold', () => {
      expect.assertions(3);

      expect(getAverageComfort(days.slice(0, 10))).toBeLessThan(
        getAverageComfort(days.slice(-10)),
      );
      expect(days.at(0)?.comfort).toBe(1);
      expect(days.at(-1)?.comfort).toBe(3);
    });

    it('rarely stays in one category two days in a row', () => {
      expect.assertions(1);

      const repeats = days.filter(
        ({ category }, index) => category === days.at(index + 1)?.category,
      );

      expect(repeats.length).toBeLessThanOrEqual(5);
    });
  });
});
