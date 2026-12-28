import { describe, expect, it } from '@jest/globals';
import { getChallenge } from '@/challenges/library';
import { type StretchState } from '@/store/types';
import { type Category, type Entry } from '@/types';
import { getOfferCopy } from '../offerCopy';

const today = '2026-12-28';

const makeEntry = (day: string, change: Partial<Entry> = {}): Entry => ({
  challengeId: 'social-002',
  day,
  finishedAt: 1,
  id: `${day} ${change.source ?? 'daily'}`,
  source: 'daily',
  status: 'done',
  updatedAt: 1,
  ...change,
});

const makeState = (
  entries: Entry[] = [],
  interests: Category[] = [],
): Pick<StretchState, 'choices' | 'entries' | 'paces' | 'recapWeek'> => ({
  choices: { comfort: 2, exclusions: [], interests },
  entries: Object.fromEntries(entries.map((entry) => [entry.id, entry])),
  paces: [],
  recapWeek: '2026-12-21',
});

describe('getOfferCopy', () => {
  it('uses the challenge and the interests after the first visit', () => {
    const copy = getOfferCopy({
      state: makeState(
        [makeEntry(today, { source: 'first' })],
        ['creative', 'mindful', 'social'],
      ),
      today,
      trigger: 'onboarding',
    });

    expect(copy.title).toBe('Want more moments like that?');
    expect(copy.lead).toContain(getChallenge('social-002')?.text);
    expect(copy.benefits[0].text).toBe(
      'Up to three more creative, mindful, or social challenges a day',
    );
  });

  it('claims nothing was finished when nothing was', () => {
    const copy = getOfferCopy({
      state: makeState(),
      today,
      trigger: 'onboarding',
    });

    expect(copy.title).toBe('There’s more to explore');
    expect(copy.lead).toBeUndefined();
    expect(copy.benefits[0].text).toBe(
      'Up to three more challenges a day, of any kind',
    );
  });

  it.each([
    ['extras', 'Extra challenges', 'extras'],
    ['insights', 'Your insights', 'insights'],
    ['journeys', 'All three journeys', 'journeys'],
    ['memories', 'All your memories', 'memories'],
    ['search', 'Search your memories', 'memories'],
    ['swaps', 'More swaps', 'extras'],
  ] as const)('names %s when it was tapped', (feature, title, first) => {
    const copy = getOfferCopy({
      feature,
      state: makeState(),
      today,
      trigger: 'feature',
    });

    expect(copy.title).toBe(title);
    expect(copy.lead).toContain('part of Stretch+');
    expect(copy.benefits[0].feature).toBe(first);
    expect(new Set(copy.benefits.map((benefit) => benefit.feature)).size).toBe(
      4,
    );
  });

  it('counts the memories someone would see again', () => {
    const copy = getOfferCopy({
      feature: 'memories',
      state: makeState([
        makeEntry('2026-06-01'),
        makeEntry('2026-06-02'),
        makeEntry(today),
        makeEntry('2026-06-03', { deletedAt: 5 }),
      ]),
      today,
      trigger: 'feature',
    });

    expect(copy.benefits[0].text).toBe('All 3 of your memories, with search');
  });

  it.each([
    [['2026-12-21'], 'One day last week had something new in it'],
    [
      ['2026-12-21', '2026-12-23', '2026-12-27'],
      '3 days last week had something new in them',
    ],
    [
      [21, 22, 23, 24, 25, 26, 27].map((date) => `2026-12-${date}`),
      'Every day last week had something new in it',
    ],
  ])('uses their own week after a recap', (days, title) => {
    const copy = getOfferCopy({
      state: makeState(days.map((day) => makeEntry(day))),
      today,
      trigger: 'recap',
    });

    expect(copy.title).toBe(title);
    expect(copy.benefits[0].feature).toBe('insights');
  });

  it('says this week on the Sunday of the recap', () => {
    const copy = getOfferCopy({
      state: makeState([makeEntry('2026-12-21')]),
      today: '2026-12-27',
      trigger: 'recap',
    });

    expect(copy.title).toBe('One day this week had something new in it');
  });
});
