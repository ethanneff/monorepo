import { describe, expect, it } from '@jest/globals';
import { getJourney, journeys } from '@/challenges/journeys';
import { challenges, getChallenge } from '@/challenges/library';
import { pickDaily } from '@/challenges/pick';
import { type Ability, type Challenge } from '@/challenges/types';
import { addDays } from '@/rules/days';
import { makeEntry } from '@/rules/testing';
import { type Entry, type Exclusion } from '@/types';
import { getJourneyPlan } from '../journey';

const today = '2026-12-28';
const PEOPLE = 60;

type Person = {
  /** How many days of the app they did before. */
  before?: number;
  exclusions: Exclusion[];
  hard?: Ability[];
};

const body: Ability[] = ['hearing', 'moving', 'seeing', 'standing'];

const people: [string, Person][] = [
  ['leaves out others', { exclusions: ['company'] }],
  [
    'leaves out everything',
    {
      exclusions: ['company', 'goingOut', 'physical', 'spending', 'strangers'],
    },
  ],
  ['finds everything hard', { exclusions: [], hard: body }],
  ['finds it hard and is alone', { exclusions: ['company'], hard: body }],
  ['used the app for 60 days', { before: 60, exclusions: [] }],
  ['did so alone', { before: 60, exclusions: ['company'] }],
];

const isAway = ({ cost, trip }: Challenge): boolean =>
  trip === true || cost === 'small';

const makeChoices = ({ exclusions, hard }: Person) => ({
  comfort: 3 as const,
  exclusions,
  hard,
  interests: [],
});

const live = (person: Person, seed: string): Entry[] => {
  const entries: Entry[] = [];

  for (let day = -(person.before ?? 0); day < 0; day += 1) {
    const now = addDays(today, day);
    const { id } = pickDaily({
      choices: makeChoices(person),
      entries,
      seed,
      today: now,
    });

    entries.push(makeEntry(now, { challengeId: id }));
  }

  return entries;
};

/** The days of a journey for many people who are alike. */
const makePlans = (id: string, person: Person): Challenge[][] =>
  Array.from({ length: person.before === undefined ? PEOPLE : 8 }, (_, n) => {
    const seed = `person-${n}`;
    const entries = live(person, seed);

    return getJourneyPlan(id, {
      choices: makeChoices(person),
      entries: Object.fromEntries(entries.map((entry) => [entry.id, entry])),
      seed,
    }).days.flatMap((day) => getChallenge(day) ?? []);
  });

describe.each(journeys.map(({ id }) => id))('the filled days of %s', (id) => {
  const journey = getJourney(id);
  const own = new Set([
    ...(journey?.days ?? []),
    ...(journey?.alone?.days ?? []),
    ...(journey?.spares ?? []),
    ...challenges
      .filter(({ arrival }) => arrival === id)
      .map((ending) => ending.id),
  ]);

  it.each(people)(
    'keep to it, without a trip or a cost, for one who %s',
    (_name, person) => {
      expect.assertions(3);

      const plans = makePlans(id, person);
      const days = plans.flat();

      expect(days).toHaveLength(plans.length * 30);
      expect(days.filter((day) => isAway(day))).toStrictEqual([]);
      expect(
        days.filter((day) => !own.has(day.id)).length / days.length,
      ).toBeLessThan(0.02);
    },
  );
});

const getComfort = (days: Challenge[]): number =>
  days.reduce((total, { comfort }) => total + comfort, 0);

describe('courage for a bold person alone, after 60 days', () => {
  const journey = getJourney('courage');
  const own = new Set([
    ...(journey?.alone?.days ?? []),
    ...(journey?.spares ?? []),
  ]);
  const isOff = ({ arrival, id }: Challenge): boolean =>
    arrival === undefined && !own.has(id);
  const person: Person = { before: 60, exclusions: ['company'] };
  const lives = Array.from({ length: 40 }, (_, n) => {
    const entries = live(person, `person-${n}`);
    const { days } = getJourneyPlan('courage', {
      choices: makeChoices(person),
      entries: Object.fromEntries(entries.map((entry) => [entry.id, entry])),
      seed: `person-${n}`,
    });

    return { days: days.flatMap((day) => getChallenge(day) ?? []), entries };
  });

  it('leaves its subject on two days at most', () => {
    expect.assertions(1);

    const off = lives.map(
      ({ days }) => days.filter((day) => isOff(day)).length,
    );

    expect(Math.max(...off)).toBeLessThanOrEqual(2);
  });

  it('still climbs for four in five', () => {
    expect.assertions(1);

    const climbing = lives.filter(
      ({ days }) => getComfort(days.slice(0, 10)) < getComfort(days.slice(-10)),
    );

    expect(climbing.length / lives.length).toBeGreaterThanOrEqual(0.8);
  });

  it('gives nothing again within 30 days', () => {
    expect.assertions(1);

    const recent = lives.flatMap(({ days, entries }) => {
      const done = new Set(
        entries
          .filter(({ day }) => day >= addDays(today, -31))
          .map(({ challengeId }) => challengeId),
      );

      return days.filter(({ id }) => done.has(id));
    });

    expect(recent).toStrictEqual([]);
  });
});
