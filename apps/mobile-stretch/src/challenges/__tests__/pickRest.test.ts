import { describe, expect, it, jest } from '@jest/globals';
import { type Entry } from '@/types';
import { addDays } from '../../rules/days';
import { makeEntry } from '../../rules/testing';
import { pickDaily } from '../pick';
import { narrowest, narrowPool } from '../testing';

jest.mock('../library', () => jest.requireActual('../testing'));

const today = '2026-10-15';
const [target, ...others] = narrowPool;

const pick = (entries: Entry[]): string =>
  pickDaily({ choices: narrowest, entries, seed: 'person', today }).id;

const finish = (id: string, daysAgo: number): Entry =>
  makeEntry(addDays(today, -daysAgo), { challengeId: id });

describe('pickDaily after a while', () => {
  it('keeps a finished challenge away for 90 days', () => {
    expect.assertions(2);

    const rest = others.map(({ id }) => finish(id, 90));

    expect(pick([...rest, finish(target.id, 91)])).toBe(target.id);
    expect(pick([...rest.slice(1), finish(target.id, 90)])).toBe(others[0].id);
  });

  it('keeps a swapped challenge away for 14 days', () => {
    expect.assertions(2);

    const rest = others.map(({ id }) => finish(id, 30));
    const swap = (daysAgo: number): Entry => ({
      ...finish(target.id, daysAgo),
      status: 'swapped',
    });

    expect(pick([...rest, swap(15)])).toBe(target.id);
    expect(pick([...rest.slice(1), swap(14)])).toBe(others[0].id);
  });

  it('counts a finished challenge even when its memory was deleted', () => {
    expect.assertions(1);

    const rest = others.slice(1).map(({ id }) => finish(id, 30));

    expect(pick([...rest, { ...finish(target.id, 5), deletedAt: 1 }])).toBe(
      others[0].id,
    );
  });

  it('uses the category of yesterday when nothing else is left', () => {
    expect.assertions(1);

    const rest = others.map(({ id }) => finish(id, 5));

    expect(pick([...rest, finish('adventurous-plain-2-0', 1)])).toBe(target.id);
  });

  it('repeats what was done longest ago when nothing is left', () => {
    expect.assertions(2);

    const entries = narrowPool.map(({ id }, index) => finish(id, index + 1));
    const [second, first] = narrowPool.slice(-2);
    const swapped: Entry = { ...finish(first.id, 0), status: 'swapped' };

    expect(pick(entries)).toBe(first.id);
    expect(pick([...entries, swapped])).toBe(second.id);
  });

  it('repeats a finished challenge before one swapped lately', () => {
    expect.assertions(1);

    const rest = others.map(({ id }) => finish(id, 5));
    const swapped: Entry = { ...finish(target.id, 10), status: 'swapped' };

    expect(pick([...rest, swapped])).not.toBe(target.id);
  });

  it('still answers when everything was swapped today', () => {
    expect.assertions(1);

    const swaps = narrowPool.map(({ id }): Entry => ({
      ...finish(id, 0),
      status: 'swapped',
    }));

    expect(narrowPool.map(({ id }) => id)).toContain(pick(swaps));
  });
});
