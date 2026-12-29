import { describe, expect, it, jest } from '@jest/globals';
import { addDays } from '../../rules/days';
import { makeEntry } from '../../rules/testing';
import { pickErrand } from '../pickErrand';
import { challenges, everything } from '../testing';

jest.mock('../library', () => jest.requireActual('../testing'));

const today = '2026-10-15';

const offer = () =>
  Array.from({ length: 400 }, (_, day) =>
    pickErrand({
      choices: everything,
      entries: [],
      seed: 'person',
      today: addDays(today, day),
    }),
  ).flatMap((challenge) => challenge ?? []);

describe('pickErrand', () => {
  it('offers only what works on an errand, about one day in four', () => {
    expect.assertions(3);

    const offers = offer();

    expect(offers.length).toBeGreaterThan(70);
    expect(offers.length).toBeLessThan(130);
    expect(
      offers.filter(({ needs }) => !needs?.includes('errand')),
    ).toStrictEqual([]);
  });

  it('says the same all day', () => {
    expect.assertions(1);

    expect(offer()).toStrictEqual(offer());
  });

  it('offers nothing that was done lately', () => {
    expect.assertions(1);

    const entries = challenges.map(({ id }) =>
      makeEntry(today, { challengeId: id }),
    );

    expect(
      pickErrand({
        choices: everything,
        entries,
        seed: 'person',
        today: addDays(today, 1),
      }),
    ).toBeUndefined();
  });
});
