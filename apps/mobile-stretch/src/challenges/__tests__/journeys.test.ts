import { describe, expect, it } from '@jest/globals';
import { type Exclusion } from '@/types';
import { getJourney, journeys } from '../journeys';
import { challenges, getChallenge } from '../library';
import { isPossible } from '../pickPool';
import { type Challenge } from '../types';

const getDays = (id: string): Challenge[] =>
  (getJourney(id)?.days ?? []).flatMap((day) => getChallenge(day) ?? []);

const getAverageComfort = (days: Challenge[]): number =>
  days.reduce((total, { comfort }) => total + comfort, 0) / days.length;

const find = (ids: string[] = []): Challenge[] =>
  ids.flatMap((id) => getChallenge(id) ?? []);

const aloneDays = find(journeys[0].alone?.days);
const aloneIds = [
  ...aloneDays.map(({ id }) => id),
  ...find(journeys[0].alone?.spares).map(({ id }) => id),
];

/** Neither gentle, nor in need of anything a day may not have. */
const isBraveAlone = ({ comfort, needs, seasons, trip }: Challenge): boolean =>
  comfort > 1 && [needs, seasons, trip].every((limit) => limit === undefined);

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

  it('has a courage of its own for someone alone, in days that suit any day', () => {
    expect.assertions(4);

    const others = new Set(
      journeys.slice(1).flatMap((journey) => journey.days),
    );

    expect(aloneDays).toHaveLength(30);
    expect(new Set(aloneIds).size).toBe(aloneIds.length);
    expect(aloneIds.filter((id) => others.has(id))).toStrictEqual([]);
    expect(
      find(aloneIds).filter((challenge) => !isBraveAlone(challenge)),
    ).toStrictEqual([]);
  });

  it('works up to the same ending alone', () => {
    expect.assertions(2);

    expect(getAverageComfort(aloneDays.slice(0, 10))).toBeLessThan(
      getAverageComfort(aloneDays.slice(-10)),
    );
    expect(aloneDays.at(-1)?.id).toBe(journeys[0].days.at(-1));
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
