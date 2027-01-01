import { describe, expect, it, jest } from '@jest/globals';
import { type Entry } from '@/types';
import { addDays } from '../../rules/days';
import { makeEntry } from '../../rules/testing';
import { type ExtrasInput, offerExtras } from '../pickExtras';
import { challenges, everything, narrowest } from '../testing';
import { type Challenge, type Choices, type Need } from '../types';

jest.mock('../library', () => jest.requireActual('../testing'));

const today = '2026-10-15';
const gentle: Choices = { ...everything, comfort: 1 };

const finish = (
  { id }: Challenge,
  daysAgo: number,
  overrides: Partial<Entry> = {},
): Entry =>
  makeEntry(addDays(today, -daysAgo), {
    challengeId: id,
    source: 'extra',
    ...overrides,
  });

/** Someone who did everything at Gentle, two a day, until lately. */
const finishGentle = (overrides: Partial<Entry> = {}): Entry[] =>
  challenges
    .filter(({ comfort }) => comfort === 1)
    .map((challenge, index) =>
      finish(challenge, Math.floor(index / 2) + 1, overrides),
    );

const offer = (input: Partial<ExtrasInput>) =>
  offerExtras({ choices: gentle, entries: [], today, ...input });

/** How many of these someone who did all else today is offered. */
const countOffered = (
  fits: (challenge: Challenge) => boolean,
  input: Partial<ExtrasInput> = {},
): number =>
  challenges
    .filter((challenge) => fits(challenge))
    .filter(({ id }) => {
      const entries = challenges
        .filter((other) => other.id !== id)
        .map((other) => finish(other, 0));

      return offer({ choices: everything, entries, ...input }).fresh.length > 0;
    }).length;

const rateInTurn = (entries: Entry[]): Entry[] =>
  entries.map((entry, index) => ({ ...entry, longer: index % 2 ? 4 : 3 }));

const getChallenges = (
  ...others: (undefined | { challenges: Challenge[] })[]
): Challenge[] => others.flatMap((other) => other?.challenges ?? []);

const getDays = (picks: Challenge[] = [], entries: Entry[] = []) =>
  picks.map(
    ({ id }) => entries.find(({ challengeId }) => challengeId === id)?.day,
  );

const isTrip = ({ trip }: Challenge): boolean => trip === true;

const asksFor =
  (need: Need) =>
  ({ needs }: Challenge): boolean =>
    needs?.includes(need) === true;

describe('new extras', () => {
  it('offers three different challenges that fit the choices', () => {
    expect.assertions(2);

    const choices: Choices = { ...everything, exclusions: ['strangers'] };
    const extras = offer({ choices }).fresh;

    expect(new Set(extras).size).toBe(3);
    expect(
      extras.filter(({ exclusions }) => exclusions.includes('strangers')),
    ).toStrictEqual([]);
  });

  it('narrows to a category and to the minutes available', () => {
    expect.assertions(3);

    const extras = offer({
      category: 'creative',
      choices: everything,
      minutes: 2,
    }).fresh;

    expect(extras).toHaveLength(3);
    expect(new Set(extras.map(({ category }) => category))).toStrictEqual(
      new Set(['creative']),
    );
    expect(Math.max(...extras.map(({ minutes }) => minutes))).toBe(2);
  });

  it('keeps the other offers in place when one is taken', () => {
    expect.assertions(2);

    const [first, second, third] = offer({ choices: everything }).fresh;
    const taken = makeEntry(today, { challengeId: first.id, status: 'active' });
    const next = offer({ choices: everything, entries: [taken] }).fresh;

    expect(next).toStrictEqual(expect.arrayContaining([second, third]));
    expect(next).not.toContain(first);
  });

  it('offers nothing rather than repeat a recent challenge', () => {
    expect.assertions(1);

    const entries = challenges.map((challenge) => finish(challenge, 30));

    expect(offer({ choices: everything, entries }).fresh).toStrictEqual([]);
  });

  it('leaves trips out of a limited time', () => {
    expect.assertions(2);

    expect(countOffered(isTrip, { minutes: 3 })).toBe(0);
    expect(countOffered(isTrip)).toBe(5);
  });

  it('offers what needs daylight only while there is some, and no errands', () => {
    expect.assertions(3);

    expect(countOffered(asksFor('daylight'))).toBe(0);
    expect(countOffered(asksFor('daylight'), { isLight: true })).toBe(5);
    expect(countOffered(asksFor('errand'), { isLight: true })).toBe(0);
  });

  it('leaves what the daily challenge needs', () => {
    expect.assertions(2);

    const { bolder, fresh } = offer({ choices: narrowest });

    expect(fresh).toHaveLength(0);
    expect(bolder?.challenges).toHaveLength(3);
  });
});

describe('offerExtras', () => {
  it('offers three kinds, starting with what someone likes', () => {
    expect.assertions(3);

    const { fresh, ...rest } = offer({
      choices: { ...everything, interests: ['social', 'mindful'] },
    });
    const kinds = fresh.map(({ category }) => category);

    expect(kinds.slice(0, 2)).toStrictEqual(['social', 'mindful']);
    expect(new Set(kinds).size).toBe(3);
    expect(rest).toStrictEqual({});
  });

  it('offers the next level up when little is left', () => {
    expect.assertions(3);

    const { bolder, fresh } = offer({
      category: 'creative',
      entries: finishGentle(),
      minutes: 4,
    });

    expect(fresh).toStrictEqual([]);
    expect(bolder?.comfort).toBe(2);
    expect(
      bolder?.challenges.map(({ category, comfort, minutes }) => [
        category,
        comfort,
        minutes <= 4,
      ]),
    ).toStrictEqual(Array.from({ length: 3 }, () => ['creative', 2, true]));
  });

  it('has nothing bolder than bold', () => {
    expect.assertions(1);

    const entries = challenges.map((challenge) => finish(challenge, 40));

    expect(offer({ choices: everything, entries }).bolder).toBeUndefined();
  });

  it('offers favorites from longest ago, but none of the last 30 days', () => {
    expect.assertions(3);

    const entries = rateInTurn(finishGentle());
    const { again } = offer({ entries });
    const oldest = entries
      .filter(({ longer }) => longer === 4)
      .filter(
        ({ challengeId }) =>
          !/daylight|early|ending|errand|job|summer|winter/u.test(challengeId),
      )
      .toReversed();

    expect(again?.isFavorite).toBe(true);
    expect(getDays(again?.challenges, entries)).toStrictEqual(
      oldest.slice(0, 3).map(({ day }) => day),
    );
    expect(
      offer({ entries: finishGentle({ day: addDays(today, -29), longer: 5 }) })
        .again,
    ).toBeUndefined();
  });

  it('offers what else was done when nothing felt long, except short days', () => {
    expect.assertions(3);

    const { again } = offer({ entries: finishGentle() });

    expect(again?.isFavorite).toBe(false);
    expect(again?.challenges).toHaveLength(3);
    expect(
      offer({ entries: finishGentle({ longer: 2 }) }).again,
    ).toBeUndefined();
  });

  it('never brings back a memory that was deleted, or swapped since', () => {
    expect.assertions(2);

    const entries = finishGentle({ longer: 5 });
    const swaps = entries.map((entry): Entry => ({
      ...entry,
      day: addDays(today, -1),
      id: `swap-${entry.id}`,
      status: 'swapped',
    }));

    expect(
      offer({ entries: finishGentle({ deletedAt: 1 }) }).again,
    ).toBeUndefined();
    expect(offer({ entries: [...entries, ...swaps] }).again).toBeUndefined();
  });

  it('keeps to what someone left out', () => {
    expect.assertions(2);

    const { again, bolder } = offer({
      choices: { ...gentle, exclusions: ['strangers'] },
      entries: finishGentle({ longer: 5 }),
    });
    const all = getChallenges(again, bolder);

    expect(all).toHaveLength(6);
    expect(
      all.filter(({ exclusions }) => exclusions.includes('strangers')),
    ).toStrictEqual([]);
  });
});
