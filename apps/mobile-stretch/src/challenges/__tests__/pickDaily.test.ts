import { describe, expect, it, jest } from '@jest/globals';
import { type Category, type Comfort, type Entry, type Rating } from '@/types';
import { addDays } from '../../rules/days';
import { makeEntry } from '../../rules/testing';
import { challenges } from '../library';
import { pickDaily } from '../pick';
import { everything, narrowest } from '../testing';
import { type Challenge, type Choices } from '../types';

jest.mock('../library', () => jest.requireActual('../testing'));

const today = '2026-10-15';
const yesterday = addDays(today, -1);

const draw = (
  overrides: { choices?: Choices; entries?: Entry[]; today?: string } = {},
): Challenge[] =>
  Array.from({ length: 3000 }, (_, index) =>
    pickDaily({
      choices: everything,
      entries: [],
      seed: `person-${index}`,
      today,
      ...overrides,
    }),
  );

const getCategoryShare = (picks: Challenge[], category: Category): number =>
  picks.filter((pick) => pick.category === category).length / picks.length;

/** Picks of the days before, each of another category than the day after. */
const pickBefore = (levels: Comfort[]): Entry[] =>
  levels.map((comfort, index) =>
    makeEntry(addDays(today, index - levels.length), {
      challengeId: `${index % 2 ? 'social' : 'mindful'}-plain-${comfort}-0`,
    }),
  );

const getGentlerShare = (entries: Entry[]): number => {
  const picks = draw({ entries });

  return picks.filter(({ comfort }) => comfort < 3).length / picks.length;
};

const getSeasons = (day: string): string[] => {
  const seasons = draw({ choices: narrowest, today: day }).flatMap(
    ({ season }) => season ?? [],
  );

  return [...new Set(seasons)];
};

const rateSocial = (longer: Rating): Entry[] =>
  Array.from({ length: 200 }, (_, index) =>
    makeEntry(addDays(today, -2 - (index % 80)), {
      challengeId: index % 5 ? 'mindful-plain-1-0' : 'social-plain-1-0',
      longer: index % 5 ? 3 : longer,
    }),
  );

const swapSocial = (daysAgo: number, count: number): number =>
  getCategoryShare(
    draw({
      entries: Array.from({ length: count }, (_, index) =>
        makeEntry(addDays(today, -daysAgo), {
          challengeId: `social-plain-3-${index}`,
          status: 'swapped',
        }),
      ),
    }),
    'social',
  );

const breaksChoices = (
  { comfort, exclusions }: Challenge,
  choices: Choices,
): boolean =>
  comfort > choices.comfort ||
  exclusions.some((tag) => choices.exclusions.includes(tag));

const swap = ({ id }: Challenge): Entry =>
  makeEntry(today, { challengeId: id, status: 'swapped' });

describe('pickDaily', () => {
  it('gives different people and different days different challenges', () => {
    expect.assertions(2);

    const days = Array.from({ length: 50 }, (_, index) =>
      pickDaily({
        choices: everything,
        entries: [],
        seed: 'person',
        today: addDays(today, index),
      }),
    );

    expect(new Set(draw()).size).toBe(40);
    expect(new Set(days).size).toBeGreaterThan(20);
  });

  it('keeps the challenge after finishing it, taking extras, or swapping an extra', () => {
    expect.assertions(4);

    const input = { choices: everything, seed: 'person', today };
    const pick = pickDaily({ ...input, entries: [] });
    const others = challenges.filter(({ id }) => id !== pick.id);
    const extras = others.map(({ id }) =>
      makeEntry(today, { challengeId: id, longer: 5, source: 'extra' }),
    );
    const active = makeEntry(today, { challengeId: pick.id, status: 'active' });
    const done = makeEntry(today, { challengeId: pick.id, longer: 5 });

    expect(pickDaily({ ...input, entries: [active] })).toBe(pick);
    expect(pickDaily({ ...input, entries: [done] })).toBe(pick);
    expect(pickDaily({ ...input, entries: [done, ...extras] })).toBe(pick);
    expect(
      pickDaily({ ...input, entries: others.map((other) => swap(other)) }),
    ).toBe(pick);
  });

  it('moves on with each swap, then stays there', () => {
    expect.assertions(2);

    const input = { choices: everything, seed: 'person', today };
    const first = pickDaily({ ...input, entries: [] });
    const second = pickDaily({ ...input, entries: [swap(first)] });
    const swaps = [swap(first), swap(second)];
    const third = pickDaily({ ...input, entries: swaps });
    const done = makeEntry(today, { challengeId: third.id });

    expect(new Set([first, second, third]).size).toBe(3);
    expect(pickDaily({ ...input, entries: [...swaps, done] })).toBe(third);
  });

  it('never goes past the comfort level or into an exclusion', () => {
    expect.assertions(1);

    const choices: Choices = {
      comfort: 2,
      exclusions: ['strangers'],
      interests: [],
    };
    const picks = draw({ choices });

    expect(picks.filter((pick) => breaksChoices(pick, choices))).toStrictEqual(
      [],
    );
  });

  it('starts at the chosen level, and never goes below it twice in four picks', () => {
    expect.assertions(5);

    expect(getGentlerShare([])).toBe(0);
    expect(getGentlerShare(pickBefore([3, 3]))).toBe(0);
    expect(getGentlerShare(pickBefore([1, 3, 3]))).toBe(0);
    expect(getGentlerShare(pickBefore([1, 3, 3, 3]))).toBeGreaterThan(0.3);
    expect(getGentlerShare(pickBefore([1, 3, 3, 3]))).toBeLessThan(0.5);
  });

  it('goes to the next level down more often than to the last', () => {
    expect.assertions(1);

    const picks = draw({ entries: pickBefore([3, 3, 3]) });
    const [gentle, curious] = [1, 2].map(
      (level) => picks.filter(({ comfort }) => comfort === level).length,
    );

    expect(curious).toBeGreaterThan(2 * gentle);
  });

  it('uses what needs company, a job, or an early start only when it is there', () => {
    expect.assertions(4);

    const getNeeds = (choices: Partial<Choices>): string[] => [
      ...new Set(
        draw({ choices: { ...everything, comfort: 1, ...choices } }).flatMap(
          ({ needs = [] }) => needs,
        ),
      ),
    ];

    expect(getNeeds({})).toStrictEqual(['company']);
    expect(getNeeds({ exclusions: ['company'] })).toStrictEqual([]);
    expect(new Set(getNeeds({ hasJob: true }))).toStrictEqual(
      new Set(['company', 'job']),
    );
    expect(new Set(getNeeds({ isEarly: true }))).toStrictEqual(
      new Set(['company', 'early']),
    );
  });

  it('picks a chosen category about 3 times as often as another', () => {
    expect.assertions(1);

    const picks = draw({ choices: { ...everything, interests: ['social'] } });
    const ratio =
      getCategoryShare(picks, 'social') / getCategoryShare(picks, 'mindful');

    expect(Math.abs(ratio - 3)).toBeLessThan(0.5);
  });

  it.each([
    ['2026-05-31', []],
    ['2026-06-01', ['summer']],
    ['2026-09-30', ['summer']],
    ['2026-10-01', []],
    ['2026-11-30', []],
    ['2026-12-01', ['winter']],
    ['2027-03-31', ['winter']],
    ['2027-04-01', []],
  ])('on %s offers these seasons: %j', (day, expected) => {
    expect.assertions(1);

    expect(getSeasons(day)).toStrictEqual(expected);
  });

  it('avoids what came yesterday, done or swapped, but not an extra', () => {
    expect.assertions(3);

    const picks = draw({
      entries: [
        makeEntry(yesterday, { challengeId: 'social-plain-1-0' }),
        makeEntry(yesterday, {
          challengeId: 'mindful-plain-1-0',
          source: 'extra',
        }),
        makeEntry(yesterday, {
          challengeId: 'creative-plain-1-0',
          status: 'swapped',
        }),
      ],
    });

    expect(getCategoryShare(picks, 'social')).toBe(0);
    expect(getCategoryShare(picks, 'mindful')).toBeGreaterThan(0.25);
    expect(getCategoryShare(picks, 'creative')).toBe(0);
  });

  it('gives another category than the one just swapped', () => {
    expect.assertions(1);

    const entries = [
      makeEntry(today, {
        challengeId: 'social-plain-3-0',
        status: 'swapped',
      }),
    ];

    expect(getCategoryShare(draw({ entries }), 'social')).toBe(0);
  });

  it('picks a swapped category less for two weeks', () => {
    expect.assertions(3);

    expect(swapSocial(14, 1)).toBeCloseTo(0.13, 1);
    expect(swapSocial(14, 5)).toBeLessThan(0.05);
    expect(swapSocial(15, 5)).toBeCloseTo(0.2, 1);
  });

  it('picks loved categories more often, and others as before', () => {
    expect.assertions(4);

    const loved = draw({ entries: rateSocial(5) });
    const same = draw({ entries: rateSocial(3) });
    const ratio =
      getCategoryShare(loved, 'social') / getCategoryShare(loved, 'creative');

    expect(ratio).toBeGreaterThan(2);
    expect(ratio).toBeLessThan(3);
    expect(getCategoryShare(same, 'social')).toBeCloseTo(0.2, 1);
    expect(
      getCategoryShare(draw({ entries: rateSocial(1) }), 'social'),
    ).toBeCloseTo(0.2, 1);
  });

  it('ignores entries for challenges that no longer exist', () => {
    expect.assertions(1);

    const input = { choices: everything, seed: 'person', today };
    const gone = makeEntry(yesterday, { challengeId: 'gone' });

    expect(pickDaily({ ...input, entries: [gone] })).toBe(
      pickDaily({ ...input, entries: [] }),
    );
  });
});
