import { describe, expect, it } from '@jest/globals';
import { getChallenge } from '@/challenges/library';
import { addDays, getDay } from '@/rules/days';
import { makeDemo } from '../../scripts/demoDays';

const now = new Date(2027, 1, 10, 15).getTime();
const { entries } = makeDemo(now);

describe('the demo account', () => {
  it('has 60 days with one real challenge each, up to yesterday', () => {
    const days = entries.map(({ day }) => day);

    expect(new Set(days).size).toBe(60);
    expect(days[0]).toBe('2027-02-09');
    expect([...days].sort((a, b) => b.localeCompare(a))).toStrictEqual(days);
    expect(
      entries.filter(({ challenge_id: id }) => !getChallenge(id)),
    ).toStrictEqual([]);
    expect(new Set(entries.map((entry) => entry.challenge_id)).size).toBe(60);
  });

  it('has memories that only Stretch+ shows', () => {
    const limit = addDays(getDay(now), -30);

    expect(entries.filter(({ day }) => day < limit).length).toBeGreaterThan(25);
  });
});
