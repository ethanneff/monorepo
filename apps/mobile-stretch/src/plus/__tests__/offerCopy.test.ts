import { describe, expect, it } from '@jest/globals';
import { type StretchState } from '@/store/types';
import { type Category, type Entry, type Rating } from '@/types';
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

const makeState = ({
  entries = [],
  interests = [],
  journey,
}: {
  entries?: Entry[];
  interests?: Category[];
  journey?: { id: string; startedOn: string };
} = {}): Pick<
  StretchState,
  'choices' | 'entries' | 'journey' | 'paces' | 'recapWeek' | 'seed'
> => ({
  choices: { comfort: 2, exclusions: [], interests },
  entries: Object.fromEntries(entries.map((entry) => [entry.id, entry])),
  journey,
  paces: [],
  recapWeek: '2026-12-21',
  seed: 'seed',
});

/** Days of one kind, newest first, that felt this long. */
const rate = (challengeId: string, ratings: Rating[], start: number): Entry[] =>
  ratings.map((longer, index) =>
    makeEntry(`2026-12-${start - index}`, { challengeId, longer }),
  );

const freeDays = [1, 2, 3].map((day) =>
  makeEntry(`2026-12-2${day}`, { journeyId: 'courage', source: 'journey' }),
);

const getPlain = (input: Parameters<typeof makeState>[0] = {}) =>
  getOfferCopy({ state: makeState(input), today, trigger: 'feature' });

describe('the offer from You', () => {
  it('begins with the kind of day that felt longest', () => {
    const { benefits, title } = getPlain({
      entries: [
        ...rate('social-001', [5, 5, 4], 20),
        ...rate('creative-001', [2, 2, 3], 15),
      ],
    });

    expect(title).toBe('Your social days feel longest');
    expect(benefits[0].text).toBe('Up to three extra social challenges a day');
  });

  it('counts what someone kept when no kind is ahead', () => {
    const { benefits, title } = getPlain({
      entries: [makeEntry('2026-12-20'), makeEntry('2026-12-21')],
    });

    expect(title).toBe('You’ve kept 2 memories so far');
    expect(benefits[0].feature).toBe('insights');
  });

  it('begins with the memories it opens again', () => {
    const { benefits } = getPlain({
      entries: [makeEntry('2026-06-20'), makeEntry('2026-12-21')],
    });

    expect(benefits[0].text).toBe('All 2 of your memories, with search');
  });

  it('names what someone picked before there is more', () => {
    const { benefits, lead, title } = getPlain({
      interests: ['creative', 'social'],
    });

    expect(title).toBe('More of what you like');
    expect(lead).toMatch(/^You picked creative and social\./u);
    expect(benefits[0].text).toBe(
      'Up to three extra creative or social challenges a day',
    );
  });

  it('claims nothing about someone it knows nothing about', () => {
    expect(getPlain().title).toBe('There’s more to explore');
  });

  it.each([undefined, 'journeys'] as const)(
    'names the day that waits, after the free ones, for %s',
    (feature) => {
      const { benefits, lead, title } = getOfferCopy({
        feature,
        state: makeState({
          entries: freeDays,
          journey: { id: 'courage', startedOn: '2026-12-21' },
        }),
        today,
        trigger: 'feature',
      });

      expect(title).toBe('Day 4 is waiting for you');
      expect(lead).toMatch(/^You’ve done 3 days of 30 Days of Courage\./u);
      expect(benefits[0].feature).toBe('journeys');
    },
  );
});

const clearlySocial = [
  ...rate('social-001', [5, 5, 4], 20),
  ...rate('creative-001', [2, 2, 3], 15),
];

const getTapped = (
  feature: 'extras' | 'insights' | 'swaps',
  input: Parameters<typeof makeState>[0],
) =>
  getOfferCopy({ feature, state: makeState(input), today, trigger: 'feature' });

describe('the offer from a feature', () => {
  it.each([
    ['extras', 'Up to three extra social challenges a day'],
    ['insights', 'What your 6 answers say, by kind and by month'],
    ['swaps', 'Three swaps a day instead of one'],
  ] as const)('says which days feel longest for %s', (feature, first) => {
    const { benefits, lead } = getTapped(feature, {
      entries: clearlySocial,
      interests: ['creative', 'mindful', 'reflective'],
    });

    expect(lead).toBe(
      'Your social days feel longest. With Oddquest+ you get this, and more:',
    );
    expect(benefits[0].text).toBe(first);
  });

  it.each(['extras', 'swaps'] as const)(
    'says what someone picked for %s, before their answers say more',
    (feature) => {
      const { lead } = getTapped(feature, {
        interests: ['creative', 'mindful', 'social'],
      });

      expect(lead).toMatch(/^You picked creative, mindful, and social\. With/u);
    },
  );

  it('counts the answers for insights when no kind is ahead', () => {
    const { benefits, lead } = getTapped('insights', {
      entries: rate('social-001', [5, 3], 20),
      interests: ['creative'],
    });

    expect(lead).toBe('With Oddquest+ you get this, and more:');
    expect(benefits[0].text).toBe(
      'What your 2 answers say, by kind and by month',
    );
  });
});

describe('getOfferCopy', () => {
  it('uses the challenge after the first visit', () => {
    const copy = getOfferCopy({
      state: makeState({
        entries: [makeEntry(today, { source: 'first' })],
        interests: ['creative', 'mindful', 'social'],
      }),
      today,
      trigger: 'onboarding',
    });

    expect(copy.title).toMatch(/^Want more [a-z]+ days\?$/u);
    expect(copy.lead).toBe(
      'You started with something social, and you like creative and mindful things too. With Oddquest+ you get:',
    );
    expect(copy.benefits[0].feature).toBe('extras');
  });

  it('claims nothing was finished when nothing was', () => {
    const copy = getOfferCopy({
      state: makeState(),
      today,
      trigger: 'onboarding',
    });

    expect(copy.title).toBe('There’s more to explore');
    expect(copy.lead).toBe('With Oddquest+ you get:');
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
    expect(copy.lead).toContain('Oddquest+');
    expect(copy.benefits[0].feature).toBe(first);
    expect(new Set(copy.benefits.map((benefit) => benefit.feature)).size).toBe(
      4,
    );
  });

  it('counts the memories someone would see again', () => {
    const copy = getOfferCopy({
      feature: 'memories',
      state: makeState({
        entries: [
          makeEntry('2026-06-01'),
          makeEntry('2026-06-02'),
          makeEntry(today),
          makeEntry('2026-06-03', { deletedAt: 5 }),
        ],
      }),
      today,
      trigger: 'feature',
    });

    expect(copy.benefits[0].text).toBe('All 3 of your memories, with search');
  });

  it.each([
    [['2026-12-21'], 'Something new on one day last week'],
    [
      ['2026-12-21', '2026-12-23', '2026-12-27'],
      'Something new on 3 days last week',
    ],
    [
      [21, 22, 23, 24, 25, 26, 27].map((date) => `2026-12-${date}`),
      'Something new every day last week',
    ],
  ])('uses their own week after a recap', (days, title) => {
    const copy = getOfferCopy({
      state: makeState({ entries: days.map((day) => makeEntry(day)) }),
      today,
      trigger: 'recap',
    });

    expect(copy.title).toBe(title);
    expect(copy.benefits[0].feature).toBe('insights');
  });

  it('says this week on the Sunday of the recap', () => {
    const copy = getOfferCopy({
      state: makeState({ entries: [makeEntry('2026-12-21')] }),
      today: '2026-12-27',
      trigger: 'recap',
    });

    expect(copy.title).toBe('Something new on one day this week');
  });
});
