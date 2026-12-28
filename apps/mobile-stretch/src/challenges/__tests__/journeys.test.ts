import { describe, expect, it } from '@jest/globals';
import { getJourney, journeys } from '../journeys';
import { getChallenge } from '../library';
import { type Challenge } from '../types';

const getDays = (id: string): Challenge[] =>
  (getJourney(id)?.days ?? []).flatMap((day) => getChallenge(day) ?? []);

const getAverageComfort = (days: Challenge[]): number =>
  days.reduce((total, { comfort }) => total + comfort, 0) / days.length;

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

  describe.each(journeys.map(({ id }) => id))('%s', (id) => {
    const days = getDays(id);

    it('has 30 different days that all exist', () => {
      expect.assertions(2);

      expect(days).toHaveLength(30);
      expect(new Set(getJourney(id)?.days).size).toBe(30);
    });

    it('works at any time of year', () => {
      expect.assertions(1);

      expect(days.filter(({ season }) => season !== undefined)).toStrictEqual(
        [],
      );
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
