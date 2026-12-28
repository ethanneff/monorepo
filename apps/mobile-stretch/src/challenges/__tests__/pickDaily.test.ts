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

const getLevelShare = (comfort: Comfort): number => {
  const picks = draw({ choices: { ...everything, comfort } });

  return picks.filter((pick) => pick.comfort === comfort).length / picks.length;
};

const getSeasons = (day: string): string[] => {
  const seasons = draw({ choices: narrowest, today: day }).flatMap(
    ({ season }) => season ?? [],
  );

  return [...new Set(seasons)];
};

const rateSocial = (longer: Rating): Entry[] =>
  Array.from({ length: 200 }, (_, index) =>
    makeEntry(addDays(today, -100 - index), {
      challengeId: 'social-plain-1-0',
      longer,
    }),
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

    expect(new Set(draw()).size).toBeGreaterThan(100);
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

  it('picks the chosen comfort level about 6 times in 10', () => {
    expect.assertions(2);

    expect(getLevelShare(3)).toBeCloseTo(0.6, 1);
    expect(getLevelShare(2)).toBeCloseTo(0.6, 1);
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

  it('avoids the category of yesterday, but not of an extra or a swap', () => {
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
    expect(getCategoryShare(picks, 'mindful')).toBeGreaterThan(0.15);
    expect(getCategoryShare(picks, 'creative')).toBeGreaterThan(0.15);
  });

  it('picks loved categories up to twice as often, and disliked ones as before', () => {
    expect.assertions(3);

    const loved = draw({ entries: rateSocial(5) });
    const disliked = draw({ entries: rateSocial(1) });
    const ratio =
      getCategoryShare(loved, 'social') / getCategoryShare(loved, 'mindful');

    expect(ratio).toBeGreaterThan(1.6);
    expect(ratio).toBeLessThan(2.4);
    expect(getCategoryShare(disliked, 'social')).toBeCloseTo(0.2, 1);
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
