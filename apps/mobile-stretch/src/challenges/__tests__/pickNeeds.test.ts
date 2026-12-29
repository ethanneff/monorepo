import { describe, expect, it, jest } from '@jest/globals';
import { makeEntry } from '../../rules/testing';
import { pickDaily } from '../pick';
import { type Input } from '../pickOrder';
import { everything } from '../testing';
import { type Challenge, type Choices, type Need } from '../types';

jest.mock('../library', () => jest.requireActual('../testing'));

const today = '2026-10-15';
const gentle: Choices = { ...everything, comfort: 1 };

const draw = (overrides: Partial<Input> = {}): Challenge[] =>
  Array.from({ length: 2000 }, (_, index) =>
    pickDaily({
      choices: gentle,
      entries: [],
      seed: `person-${index}`,
      today,
      ...overrides,
    }),
  );

const countNeed = (picks: Challenge[], need: Need): number =>
  picks.filter(({ needs = [] }) => needs.includes(need)).length;

const getNeeds = (choices: Partial<Choices>): Set<Need> =>
  new Set(
    draw({ choices: { ...gentle, ...choices } }).flatMap(
      ({ needs = [] }) => needs,
    ),
  );

/** The kinds that were picked of the two that need good hearing. */
const getHeard = (hard: Choices['hard']): Set<string> =>
  new Set(
    draw({ choices: { ...gentle, hard } })
      .filter(({ asks }) => asks?.includes('hearing'))
      .map(({ id }) => id.replace(/^[a-z]+-/u, '')),
  );

const getKinds = (picks: Challenge[]): string[] =>
  picks.map(({ category, comfort }) => `${category} ${comfort}`);

describe('what a challenge needs', () => {
  it('is company, a job, or an early start only when it is there', () => {
    expect.assertions(4);

    expect(getNeeds({})).toStrictEqual(new Set(['company']));
    expect(getNeeds({ exclusions: ['company'] })).toStrictEqual(new Set());
    expect(getNeeds({ hasJob: true })).toStrictEqual(
      new Set(['company', 'job']),
    );
    expect(getNeeds({ isEarly: true })).toStrictEqual(
      new Set(['company', 'early']),
    );
  });

  it('is daylight only while there is some, in place of one of its kind', () => {
    expect.assertions(3);

    const [dark, light] = [false, true].map((isLight) => draw({ isLight }));

    expect(countNeed(dark, 'daylight')).toBe(0);
    expect(countNeed(light, 'daylight')).toBeGreaterThan(40);
    // What was said yesterday about today stays true at any hour.
    expect(getKinds(light)).toStrictEqual(getKinds(dark));
  });

  it('is never an errand, or the end of a journey', () => {
    expect.assertions(2);

    const picks = draw({ isLight: true });

    expect(countNeed(picks, 'errand')).toBe(0);
    expect(picks.filter(({ arrival }) => arrival !== undefined)).toHaveLength(
      0,
    );
  });

  it('is nothing that someone finds hard in both versions', () => {
    expect.assertions(3);

    expect(getHeard(['seeing'])).toStrictEqual(
      new Set(['heard', 'heard-or-seen']),
    );
    expect(getHeard(['hearing', 'moving'])).toStrictEqual(
      new Set(['heard-or-seen']),
    );
    expect(getHeard(['hearing', 'seeing'])).toStrictEqual(new Set());
  });
});

describe('the first day', () => {
  const choices: Choices = { ...everything, interests: ['social'] };
  const first = makeEntry(today, {
    challengeId: 'social-plain-1-0',
    source: 'first',
    status: 'swapped',
  });

  it('brings an interest, though its first challenge was one', () => {
    expect.assertions(1);

    const picks = draw({ choices, entries: [first] });

    expect(new Set(picks.map(({ category }) => category))).toStrictEqual(
      new Set(['social']),
    );
  });

  it('brings something else when that is swapped', () => {
    expect.assertions(1);

    const swapped = makeEntry(today, {
      challengeId: 'social-plain-3-0',
      status: 'swapped',
    });
    const picks = draw({ choices, entries: [first, swapped] });

    expect(picks.filter(({ category }) => category === 'social')).toHaveLength(
      0,
    );
  });
});
