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
import { getPool, isPossible } from '../pickPool';
import { type Ability, type Challenge, type Choices } from '../types';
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
const abilities: Ability[] = ['hearing', 'moving', 'seeing', 'standing'];

const getSets = <Item>(items: Item[]): Item[][] =>
  Array.from({ length: 2 ** items.length }, (_, index) =>
    items.filter(
      (_item, position) => Math.floor(index / 2 ** position) % 2 === 1,
    ),
  );

const combinations: Choices[] = levels.flatMap((comfort) =>
  getSets(tags).map((exclusions) => ({ comfort, exclusions, interests: [] })),
);
/** Every set of choices, also with what is hard for someone. */
const everyone: Choices[] = combinations.flatMap((choices) =>
  getSets(abilities).map((hard) => ({ ...choices, hard })),
);
// Neither has a season of its own that adds to what is left.
const plainDays = ['2027-04-15', '2027-10-15'];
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
  const picks = live(choices);
  const who = `comfort ${choices.comfort}, without ${choices.exclusions.join(' ')}, hard ${choices.hard?.join(' ')}`;
  const gentler = picks.filter(({ comfort }) => comfort < choices.comfort);

  const problems = picks.flatMap((pick, index) => {
    const last = lastSeen.get(pick.id) ?? -Infinity;
    const isUnfit =
      pick.comfort > choices.comfort || !isPossible(pick, choices);
    const label = `${who}, ${days[index]}: ${pick.id}`;

    lastSeen.set(pick.id, index);

    return [
      ...(isUnfit ? [`${label} breaks a choice`] : []),
      ...(index - last <= 90 ? [`${label} repeats`] : []),
    ];
  });

  // There is less to do alone, so more of those days are gentler.
  const most = 1 / (choices.exclusions.includes('company') ? 2 : 4);

  return gentler.length > days.length * most
    ? [...problems, `${who}: ${gentler.length} days are gentler`]
    : problems;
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

  it('leaves at least 90 for every set of choices, whatever is hard', () => {
    expect.assertions(2);

    const least = everyone.map((choices) =>
      Math.min(...plainDays.map((day) => getPool(choices, day).length)),
    );

    expect(least).toHaveLength(96 * 16);
    expect(Math.min(...least)).toBeGreaterThanOrEqual(90);
  });

  it.each<[string, Ability[]]>([
    ['nothing', []],
    ['everything', abilities],
  ])(
    'gives a year of fitting, fresh days, few of them gentler, with %s hard',
    (_name, hard) => {
      expect.assertions(1);

      expect(
        combinations.flatMap((choices) => getProblems({ ...choices, hard })),
      ).toStrictEqual([]);
    },
  );
});
