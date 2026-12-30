import { describe, expect, it } from '@jest/globals';
import { type Category, type Rating } from '@/types';
import {
  countNamed,
  getCompanyShare,
  getGentler,
  getReasons,
  getShareAfterSwaps,
  getSocialShare,
  isSocial,
  liveAll,
  makeMood,
} from '../simulate';
import { type Choices } from '../types';

const curious: Choices = {
  comfort: 2,
  exclusions: [],
  interests: ['creative', 'mindful', 'social'],
};
const bold: Choices = { comfort: 3, exclusions: [], interests: [] };

/** Swaps the first of the day when it is at the chosen level. */
const swapLevel = (choices: Choices) =>
  liveAll(
    choices,
    ({ comfort }) => (comfort === choices.comfort ? 'swap' : 4),
    20,
  );

/** Days with a social challenge always feel long, and others vary. */
const liveSocially = (mood: () => Rating) =>
  liveAll(curious, (challenge) => (isSocial(challenge) ? 5 : mood()));

const usual = liveAll(curious, () => 3);
const swappers = liveAll(curious, (challenge) =>
  isSocial(challenge) ? 'swap' : 3,
);
const fans = liveAll(curious, (challenge) => (isSocial(challenge) ? 5 : 3));

describe('sixty days of made-up people', () => {
  it.each([
    ['bold', bold],
    ['curious', curious],
  ])('keep to %s in at least three of four picks', (_name, choices) => {
    expect.assertions(4);

    const people = [
      ...liveAll(choices, () => 4, 20),
      ...swapLevel(choices),
    ].map((person) => getGentler(person));

    expect(Math.max(...people.map(({ all }) => all))).toBeLessThanOrEqual(0.25);
    expect(Math.max(...people.map(({ kept }) => kept))).toBeLessThanOrEqual(
      0.25,
    );
    expect(Math.min(...people.map(({ kept }) => kept))).toBeGreaterThan(0.05);
    expect(people.filter(({ inFirstDays }) => inFirstDays > 0)).toStrictEqual(
      [],
    );
  });

  it('need someone on about half of the bold days at most', () => {
    expect.assertions(1);

    expect(getCompanyShare(liveAll(bold, () => 4))).toBeLessThanOrEqual(0.52);
  });

  it.each<[string, Choices['exclusions']]>([
    ['someone else', ['company']],
    [
      'everything',
      ['company', 'goingOut', 'physical', 'spending', 'strangers'],
    ],
  ])('have sixty new bold days alone, leaving out %s', (_name, exclusions) => {
    expect.assertions(3);

    const people = liveAll(
      {
        ...bold,
        exclusions,
        hard: ['hearing', 'moving', 'seeing', 'standing'],
      },
      () => 4,
      10,
    );

    expect(getCompanyShare(people)).toBe(0);
    expect(
      people.filter(
        ({ picks }) =>
          new Set(picks.map(({ challenge }) => challenge.id)).size <
          picks.length,
      ),
    ).toStrictEqual([]);
    expect(
      Math.max(...people.map((person) => getGentler(person).all)),
    ).toBeLessThanOrEqual(0.3);
  });

  it('meet far less of what they swap away', () => {
    expect.assertions(3);

    expect(getSocialShare(usual, 14)).toBeGreaterThan(0.22);
    expect(getSocialShare(swappers, 7, 14)).toBeLessThan(0.2);
    expect(getSocialShare(swappers, 14)).toBeLessThan(
      0.65 * getSocialShare(usual, 14),
    );
  });

  it.each<[string, Category[]]>([
    ['nothing', []],
    ['social and two more', curious.interests],
    ['only social', ['social']],
  ])('see it once in ten days after five swaps, liking %s', (_name, liked) => {
    expect.assertions(1);

    expect(getShareAfterSwaps('social', liked)).toBeLessThanOrEqual(0.1);
  });

  it('meet more of what they rate long, within weeks', () => {
    expect.assertions(2);

    expect(getSocialShare(fans, 7, 21)).toBeGreaterThan(
      1.1 * getSocialShare(usual, 7, 21),
    );
    expect(getSocialShare(fans, 14)).toBeGreaterThan(
      1.2 * getSocialShare(usual, 14),
    );
  });

  it('hear no reason when they never swap, and rate every day the same', () => {
    expect.assertions(1);

    expect(getReasons(usual.slice(0, 10))).toStrictEqual([]);
  });

  it.each([
    ['rating', 'rated', fans],
    ['swap', 'swapped', swappers],
  ])('hear that a %s mattered only when it did', (_name, kind, people) => {
    expect.assertions(3);

    const reasons = getReasons(people.slice(0, 10));

    expect(reasons.length).toBeGreaterThan(20);
    expect(reasons.filter(({ isTrue }) => !isTrue)).toStrictEqual([]);
    expect(
      new Set(reasons.map(({ reason }) => `${reason.kind} ${reason.category}`)),
    ).toStrictEqual(new Set([`${kind} social`]));
  });

  it('are rarely told of a favorite they do not have', () => {
    expect.assertions(2);

    const mood = makeMood();
    const moody = liveAll(curious, () => mood());
    const social = liveSocially(mood);

    expect(countNamed(moody)).toBeLessThan(0.2 * moody.length);
    expect(countNamed(social, 'social')).toBeGreaterThan(0.8 * social.length);
  });
});
