import { describe, expect, it } from '@jest/globals';
import { makeEntry } from '@/rules/testing';
import { at } from '@/store/testing';
import { type Entry } from '@/types';
import { describeGains, getTrialGains } from '../getTrialGains';

/** The trial began on December 28 at three. */
const endsAt = at('2027-01-11', 15);

const finish = (day: string, hour: number, change: Partial<Entry> = {}) =>
  makeEntry(day, {
    finishedAt: at(day, hour),
    id: `${day} ${hour}`,
    ...change,
  });

describe('getTrialGains', () => {
  it('counts what was done since the trial began, by where it came from', () => {
    expect(
      getTrialGains(
        [
          finish('2026-12-28', 16),
          finish('2026-12-29', 9, { source: 'journey' }),
          finish('2026-12-29', 18, { source: 'extra' }),
          finish('2026-12-30', 9, { source: 'extra' }),
        ],
        endsAt,
      ),
    ).toStrictEqual({ days: 3, extras: 2, journeyDays: 1, memories: 4 });
  });

  it('leaves out what came before, what is open, and what was deleted', () => {
    expect(
      getTrialGains(
        [
          finish('2026-12-28', 14),
          finish('2026-12-20', 14, { source: 'extra' }),
          finish('2026-12-29', 9, { deletedAt: 5 }),
          makeEntry('2026-12-30', { source: 'extra', status: 'active' }),
        ],
        endsAt,
      ),
    ).toStrictEqual({ days: 0, extras: 0, journeyDays: 0, memories: 0 });
  });
});

describe('describeGains', () => {
  it('names each thing there is', () => {
    expect(
      describeGains({ days: 11, extras: 3, journeyDays: 5, memories: 14 }),
    ).toBe('11 days, 14 memories, 3 extras, and 5 journey days');
  });

  it('names only what there is, one of it in the singular', () => {
    expect(
      describeGains({ days: 1, extras: 0, journeyDays: 0, memories: 1 }),
    ).toBe('1 day and 1 memory');
  });

  it('is nothing when there is nothing', () => {
    expect(
      describeGains({ days: 0, extras: 0, journeyDays: 0, memories: 0 }),
    ).toBeUndefined();
  });
});
