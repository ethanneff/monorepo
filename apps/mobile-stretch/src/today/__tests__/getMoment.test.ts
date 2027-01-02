import { describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { makeEntry } from '@/rules/testing';
import { type Entry } from '@/types';
import { getMoment } from '../getMoment';

const today = '2026-12-28';

const daysAgo = (ago: number, overrides: Partial<Entry> = {}): Entry =>
  makeEntry(addDays(today, -ago), overrides);

/** A memory every day until yesterday. */
const everyDay = (count: number): Entry[] =>
  Array.from({ length: count }, (_, index) => daysAgo(index + 1));

describe('getMoment', () => {
  it('greets the first day, before and after something is finished', () => {
    expect(getMoment([], today)).toStrictEqual({ kind: 'first' });
  });

  it('knows the first challenge of the first day', () => {
    const entry = daysAgo(0, { source: 'first' });

    expect(getMoment([entry], today)).toStrictEqual({ entry, kind: 'first' });
  });

  it('brings back the first memory on day 2', () => {
    const first = daysAgo(1);

    expect(getMoment([first], today)).toStrictEqual({
      entry: first,
      kind: 'second',
    });
  });

  it('stays the same after today is finished', () => {
    const first = daysAgo(1);

    expect(getMoment([first, daysAgo(0)], today)).toMatchObject({
      entry: first,
      kind: 'second',
    });
  });

  it('shows the day that felt longest on day 7', () => {
    const longest = daysAgo(3, { id: 'longest', longer: 5 });
    const entries = [
      daysAgo(1, { longer: 4 }),
      daysAgo(2),
      longest,
      daysAgo(6, { longer: 2 }),
    ];

    expect(getMoment(entries, today)).toStrictEqual({
      entry: longest,
      kind: 'week',
    });
  });

  it('prefers a longest day with a note', () => {
    const noted = daysAgo(5, { id: 'noted', longer: 5, note: 'Cardamom' });

    expect(
      getMoment([daysAgo(1, { longer: 5 }), noted, daysAgo(6)], today),
    ).toMatchObject({ entry: noted });
  });

  it('has no longest day when no day was rated', () => {
    expect(getMoment(everyDay(6), today)).toStrictEqual({
      entry: undefined,
      kind: 'week',
    });
  });

  it('names the kind of day that felt longest on day 14', () => {
    const entries = [
      daysAgo(1, { challengeId: 'mindful-001', longer: 5 }),
      daysAgo(2, { challengeId: 'mindful-003', longer: 5 }),
      daysAgo(3, { challengeId: 'mindful-004', longer: 4 }),
      daysAgo(4, { challengeId: 'creative-001', longer: 2 }),
      daysAgo(5, { challengeId: 'creative-002', longer: 3 }),
      daysAgo(13, { challengeId: 'creative-003', longer: 3 }),
    ];

    expect(getMoment(entries, today)).toStrictEqual({
      category: 'mindful',
      entry: entries[0],
      kind: 'fortnight',
      line: '6 days saved in two weeks, and 3 of them felt longer.',
    });
  });

  it('has a day of their own on day 14, also when none was rated', () => {
    const noted = daysAgo(4, { id: 'noted', note: 'Cardamom' });
    const first = daysAgo(12, { id: 'first', longer: 5, note: 'The pier' });

    expect(
      getMoment([...everyDay(3), noted, first, daysAgo(13)], today),
    ).toStrictEqual({
      category: undefined,
      entry: noted,
      kind: 'fortnight',
      line: '6 days saved in two weeks, and 1 of them felt longer.',
    });
  });

  it('names no kind of day when that could be chance', () => {
    const entries = [
      daysAgo(1, { challengeId: 'mindful-001', longer: 4 }),
      daysAgo(2, { challengeId: 'mindful-003', longer: 4 }),
      daysAgo(3, { challengeId: 'mindful-004', longer: 4 }),
      daysAgo(4, { challengeId: 'social-001', longer: 4 }),
      daysAgo(5, { challengeId: 'social-003', longer: 4 }),
      daysAgo(13, { challengeId: 'social-004', longer: 4 }),
    ];

    expect(getMoment(entries, today)).toMatchObject({ category: undefined });
  });

  it('draws the whole month on day 30', () => {
    expect(getMoment(everyDay(29), today)).toStrictEqual({
      kind: 'month',
    });
  });

  it('waits for the next visit when a day was skipped', () => {
    const entries = [daysAgo(3), daysAgo(8)];

    expect(getMoment(entries, today)).toMatchObject({ kind: 'week' });
  });

  it('does not come again after a visit without a finished challenge', () => {
    const visit = daysAgo(1, { status: 'active' });

    expect(getMoment([daysAgo(2), visit], today)).toBeUndefined();
    expect(getMoment([daysAgo(9), visit], today)).toBeUndefined();
    expect(
      getMoment([daysAgo(9), daysAgo(4, { status: 'active' })], today),
    ).toMatchObject({ kind: 'return' });
  });

  it('comes once', () => {
    expect(getMoment(everyDay(7), today)).toBeUndefined();
    expect(getMoment(everyDay(30), today)).toBeUndefined();
  });

  it('welcomes someone back after 7 days, with what they kept', () => {
    const last = daysAgo(7);

    expect(getMoment([last, daysAgo(8), daysAgo(9)], today)).toStrictEqual({
      entry: last,
      kind: 'return',
      total: 3,
    });
    expect(getMoment([daysAgo(6), daysAgo(40)], today)).toBeUndefined();
  });

  it('leaves out deleted, open, and later entries', () => {
    const first = daysAgo(1);
    const entries = [
      first,
      daysAgo(9, { deletedAt: 1 }),
      daysAgo(1, { id: 'open', status: 'swapped' }),
      daysAgo(-1),
    ];

    expect(getMoment(entries, today)).toMatchObject({
      entry: first,
      kind: 'second',
    });
  });
});
