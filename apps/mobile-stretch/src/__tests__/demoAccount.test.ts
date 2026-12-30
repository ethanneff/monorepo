import { describe, expect, it } from '@jest/globals';
import { getChallenge } from '@/challenges/library';
import { addDays, getDay } from '@/rules/days';
import { openSettings } from '@/store/settings';
import { useStretch } from '@/store/store';
import { makeDemo } from '../../scripts/demoDays';

const now = new Date(2027, 1, 10, 15).getTime();
const { entries, profile } = makeDemo(now);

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

  it('skips the first visit, with choices the app can read', () => {
    expect(openSettings(profile, useStretch.getState())).toMatchObject({
      choices: { comfort: 2, interests: ['creative', 'mindful', 'social'] },
      onboarding: { finishedAt: entries.at(-1)?.finished_at },
      reminder: { hour: 9, minute: 0 },
    });
  });

  it('has memories that only Oddquest+ shows', () => {
    const limit = addDays(getDay(now), -30);

    expect(entries.filter(({ day }) => day < limit).length).toBeGreaterThan(25);
  });
});
