import { type Category, type Comfort, type Exclusion } from '@/types';
import { type Challenge, type Choices, type Need } from './types';

const categories: Category[] = [
  'adventurous',
  'creative',
  'mindful',
  'reflective',
  'social',
];
const levels: Comfort[] = [1, 2, 3];
const needs: Need[] = ['company', 'daylight', 'early', 'errand', 'job'];
const tags: Exclusion[] = ['goingOut', 'physical', 'spending', 'strangers'];

const make = (
  category: Category,
  name: string,
  overrides: Partial<Challenge>,
): Challenge => ({
  category,
  comfort: 1,
  cost: 'free',
  exclusions: [],
  id: `${category}-${name}`,
  minutes: 5,
  text: name,
  why: name,
  ...overrides,
});

/** Made-up challenges that stand in for the library in tests. */
export const challenges: Challenge[] = categories.flatMap((category) => [
  ...levels.flatMap((comfort) =>
    Array.from({ length: 8 }, (_, index) =>
      make(category, `plain-${comfort}-${index}`, {
        comfort,
        minutes: index + 1,
      }),
    ),
  ),
  ...tags.map((tag) => make(category, tag, { exclusions: [tag] })),
  ...needs.map((need) => make(category, need, { needs: [need] })),
  make(category, 'trip', { exclusions: ['goingOut'], minutes: 1, trip: true }),
  make(category, 'ending', { arrival: 'play', comfort: 1 }),
  make(category, 'heard', {
    asks: ['hearing'],
    exclusions: ['physical'],
  }),
  make(category, 'heard-or-seen', {
    asks: ['hearing'],
    easier: { helps: ['hearing', 'moving'], text: 'look' },
    exclusions: ['physical'],
  }),
  make(category, 'summer', { seasons: ['summer'] }),
  make(category, 'winter', { seasons: ['winter'] }),
]);

export const getChallenge = (id: string): Challenge | undefined =>
  challenges.find((challenge) => challenge.id === id);

export const everything: Choices = {
  comfort: 3,
  exclusions: [],
  interests: [],
};

export const narrowest: Choices = {
  comfort: 1,
  exclusions: ['company', ...tags],
  interests: [],
};

/** What the narrowest choices leave outside summer and winter. */
export const narrowPool = challenges.filter(({ id }) => id.includes('plain-1'));
