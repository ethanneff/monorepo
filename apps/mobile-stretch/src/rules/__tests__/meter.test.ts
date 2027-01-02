import { describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { getMeter, getNewDays } from '../meter';
import { makeEntry } from '../testing';

const today = '2026-12-27';

const ago = (days: number): string => addDays(today, -days);

describe('getMeter', () => {
  it('has nothing to say without an answer', () => {
    expect(getMeter([], today)).toBeUndefined();
    expect(getMeter([makeEntry(today)], today)).toBeUndefined();
  });

  it('is the average of the days with an answer', () => {
    const entries = [
      makeEntry(ago(2), { longer: 3 }),
      makeEntry(ago(1), { longer: 5 }),
      makeEntry(today, { longer: 4 }),
    ];

    expect(getMeter(entries, today)).toBe(80);
  });

  it('is not lowered by rest days or by days without an answer', () => {
    const entries = [
      makeEntry(ago(6), { longer: 4 }),
      makeEntry(ago(3)),
      makeEntry(today, { longer: 4 }),
    ];

    expect(getMeter(entries, today)).toBe(80);
  });

  it('is what someone said after a week away', () => {
    const entries = [
      makeEntry(ago(9), { longer: 1 }),
      makeEntry(today, { longer: 4 }),
    ];

    expect(getMeter(entries, today)).toBe(80);
  });

  it('uses the best answer of a day', () => {
    const entries = [
      makeEntry(today, { longer: 2 }),
      makeEntry(today, { challengeId: 'c2', longer: 4 }),
      makeEntry(today, { challengeId: 'c3' }),
    ];

    expect(getMeter(entries, today)).toBe(80);
  });

  it('looks only at the last 7 days', () => {
    const entries = [
      makeEntry(ago(7), { longer: 1 }),
      makeEntry(ago(6), { longer: 5 }),
    ];

    expect(getMeter(entries, today)).toBe(100);
  });

  it('ignores deleted, unfinished, and future entries', () => {
    const entries = [
      makeEntry(today, { deletedAt: 1, longer: 5 }),
      makeEntry(today, { challengeId: 'c2', longer: 5, status: 'active' }),
      makeEntry(addDays(today, 1), { longer: 5 }),
    ];

    expect(getMeter(entries, today)).toBeUndefined();
    expect(getNewDays(entries, today)).toBe(0);
  });
});

describe('getNewDays', () => {
  it('counts each of the last 7 days with something new once', () => {
    const entries = [
      makeEntry(ago(7)),
      makeEntry(ago(6)),
      makeEntry(today, { longer: 5 }),
      makeEntry(today, { challengeId: 'c2' }),
    ];

    expect(getNewDays(entries, today)).toBe(2);
  });
});
