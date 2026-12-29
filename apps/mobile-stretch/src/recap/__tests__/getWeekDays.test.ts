import { describe, expect, it } from '@jest/globals';
import { makeEntry } from '@/rules/testing';
import { getWeekDays } from '../getWeekDays';

const monday = '2026-12-21';

describe('getWeekDays', () => {
  it('says only what the person said about a day', () => {
    const entries = [
      makeEntry(monday),
      makeEntry('2026-12-22', { longer: 1 }),
      makeEntry('2026-12-23', { deletedAt: 1, longer: 5 }),
    ];

    expect(getWeekDays(entries, monday).slice(0, 3)).toStrictEqual([
      { category: undefined, day: monday, isDone: true },
      { category: undefined, day: '2026-12-22', felt: 1, isDone: true },
      { day: '2026-12-23', isDone: false },
    ]);
  });

  it('takes the answer of a day that has one without', () => {
    const entries = [
      makeEntry(monday, { challengeId: 'social-002' }),
      makeEntry(monday, { challengeId: 'creative-002', longer: 2 }),
    ];

    expect(getWeekDays(entries, monday)[0]).toMatchObject({
      category: 'creative',
      felt: 2,
    });
  });
});
