import { describe, expect, it, jest } from '@jest/globals';
import { addDays } from '../../rules/days';
import { makeEntry } from '../../rules/testing';
import { pickExtras } from '../pick';
import { everything, narrowest, narrowPool } from '../testing';

jest.mock('../library', () => jest.requireActual('../testing'));

const today = '2026-10-15';

describe('pickExtras', () => {
  it('offers three different challenges that fit the choices', () => {
    expect.assertions(2);

    const extras = pickExtras({ choices: narrowest, entries: [], today });

    expect(new Set(extras).size).toBe(3);
    expect(narrowPool).toStrictEqual(expect.arrayContaining(extras));
  });

  it('narrows to a category and to the minutes available', () => {
    expect.assertions(3);

    const extras = pickExtras({
      category: 'creative',
      choices: everything,
      entries: [],
      minutes: 2,
      today,
    });

    expect(extras).toHaveLength(3);
    expect(new Set(extras.map(({ category }) => category))).toStrictEqual(
      new Set(['creative']),
    );
    expect(Math.max(...extras.map(({ minutes }) => minutes))).toBe(2);
  });

  it('keeps the other offers in place when one is taken', () => {
    expect.assertions(2);

    const input = { choices: everything, today };
    const [first, second, third] = pickExtras({ ...input, entries: [] });
    const taken = makeEntry(today, { challengeId: first.id, status: 'active' });
    const next = pickExtras({ ...input, entries: [taken] });

    expect(next.slice(0, 2)).toStrictEqual([second, third]);
    expect(next).not.toContain(first);
  });

  it('offers nothing rather than repeat a recent challenge', () => {
    expect.assertions(1);

    const entries = narrowPool.map(({ id }) =>
      makeEntry(addDays(today, -30), { challengeId: id }),
    );

    expect(pickExtras({ choices: narrowest, entries, today })).toStrictEqual(
      [],
    );
  });
});
