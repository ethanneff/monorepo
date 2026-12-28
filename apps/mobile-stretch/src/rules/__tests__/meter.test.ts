import { describe, expect, it } from '@jest/globals';
import { addDays } from '../days';
import { getMeter } from '../points';
import { makeEntry } from '../testing';

const today = '2026-12-27';

describe('getMeter', () => {
  it('is 0 with no entries', () => {
    expect.assertions(1);

    expect(getMeter([], today)).toBe(0);
  });

  it('is 100 when every day felt much longer', () => {
    expect.assertions(1);

    const entries = Array.from({ length: 7 }, (_, index) =>
      makeEntry(addDays(today, -index), { longer: 5 }),
    );

    expect(getMeter(entries, today)).toBe(100);
  });

  it('counts an unanswered day as 3 of 5', () => {
    expect.assertions(1);

    const entries = Array.from({ length: 7 }, (_, index) =>
      makeEntry(addDays(today, -index)),
    );

    expect(getMeter(entries, today)).toBe(60);
  });

  it('counts a missed day as 0', () => {
    expect.assertions(1);

    const entries = [
      makeEntry(addDays(today, -6), { longer: 5 }),
      makeEntry(addDays(today, -4), { longer: 5 }),
      makeEntry(addDays(today, -3), { longer: 5 }),
      makeEntry(addDays(today, -2), { longer: 5 }),
      makeEntry(addDays(today, -1), { longer: 5 }),
      makeEntry(today, { longer: 5 }),
    ];

    expect(getMeter(entries, today)).toBe(86);
  });

  it('uses the best entry of the day', () => {
    expect.assertions(1);

    const entries = [
      makeEntry(today, { longer: 2 }),
      makeEntry(today, { challengeId: 'c2', longer: 4 }),
      makeEntry(today, { challengeId: 'c3' }),
    ];

    expect(getMeter(entries, today)).toBe(80);
  });

  it('looks only at the last 7 days', () => {
    expect.assertions(1);

    const entries = [
      makeEntry(addDays(today, -7), { longer: 1 }),
      ...Array.from({ length: 7 }, (_, index) =>
        makeEntry(addDays(today, -index), { longer: 5 }),
      ),
    ];

    expect(getMeter(entries, today)).toBe(100);
  });

  it('does not count today as missed until it ends', () => {
    expect.assertions(1);

    const entries = Array.from({ length: 7 }, (_, index) =>
      makeEntry(addDays(today, -index - 1), { longer: 5 }),
    );

    expect(getMeter(entries, today)).toBe(100);
  });

  it('does not count days before the first entry as missed', () => {
    expect.assertions(1);

    expect(getMeter([makeEntry(today, { longer: 5 })], today)).toBe(100);
  });

  it('ignores deleted, unfinished, and future entries', () => {
    expect.assertions(1);

    const entries = [
      makeEntry(today, { deletedAt: 1, longer: 5 }),
      makeEntry(today, { challengeId: 'c2', longer: 5, status: 'active' }),
      makeEntry(addDays(today, 1), { longer: 5 }),
    ];

    expect(getMeter(entries, today)).toBe(0);
  });
});
