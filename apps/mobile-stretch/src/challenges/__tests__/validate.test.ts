import { describe, expect, it } from '@jest/globals';
import { type Challenge } from '../types';
import { validate } from '../validate';

const make = (overrides: Partial<Challenge> = {}): Challenge => ({
  category: 'social',
  comfort: 1,
  cost: 'free',
  exclusions: [],
  id: 'social-001',
  minutes: 5,
  needs: ['company'],
  text: 'Ask a friend which song they play when nobody is home.',
  why: 'A small question can open a door.',
  ...overrides,
});

const other = make({
  category: 'creative',
  id: 'creative-001',
  needs: undefined,
  text: 'Draw the view from your window using only triangles.',
});

const makeEasier = (words: string): Partial<Challenge> => ({
  asks: ['seeing'],
  easier: { helps: ['seeing'], text: words },
});

describe('validate', () => {
  it('accepts a sound library', () => {
    expect.assertions(1);

    expect(validate([make(), other])).toStrictEqual([]);
  });

  it.each([
    'Leave your phone in a drawer for the next three hours.',
    'Live the next two hours without a clock.',
    'Wear a paper crown for an hour.',
    'Say nothing for half an hour.',
    'Keep one glove on for the next few hours.',
  ])('reports one that goes on for hours: %s', (text) => {
    expect.assertions(2);

    const problem = 'goes on for hours, not 5 minutes';

    expect(validate([{ ...other, text }])).toStrictEqual([
      `creative-001: ${problem}`,
    ]);
    expect(validate([{ ...other, ...makeEasier(text) }])).toStrictEqual([
      `creative-001: ${problem}`,
    ]);
  });

  it.each([
    'Set an alarm for an odd time in the next hour.',
    'Book one hour next week for yourself.',
    'Go through a good day again, hour by hour.',
  ])('accepts an hour that is only named: %s', (text) => {
    expect.assertions(1);

    expect(validate([{ ...other, text }])).toStrictEqual([]);
  });

  it('accepts text at every limit', () => {
    expect.assertions(1);

    expect(
      validate([
        make({ minutes: 1, text: 'a'.repeat(110), why: 'b'.repeat(90) }),
        {
          ...other,
          asks: ['moving'],
          exclusions: ['goingOut'],
          minutes: 15,
          needs: ['company', 'daylight', 'early', 'errand', 'job'],
          trip: true,
        },
      ]),
    ).toStrictEqual([]);
  });

  it.each<[string, Partial<Challenge>]>([
    ['id does not match social-000', { id: 'social-1' }],
    ['id does not match social-000', { id: 'creative-001' }],
    [
      'unknown category sporty',
      { category: 'sporty' as 'social', id: 'sporty-001' },
    ],
    ['text has 111 characters, over 110', { text: 'a'.repeat(111) }],
    ['why has 91 characters, over 90', { why: 'a'.repeat(91) }],
    ['minutes is 0, not 1 to 15', { minutes: 0 }],
    ['minutes is 16, not 1 to 15', { minutes: 16 }],
    ['minutes is 2.5, not 1 to 15', { minutes: 2.5 }],
    ['cost and the spending tag disagree', { cost: 'small' }],
    ['cost and the spending tag disagree', { exclusions: ['spending'] }],
    [
      'company belongs in needs, not in exclusions',
      { exclusions: ['company'] },
    ],
    [
      'unknown need in company, job, luck',
      { needs: ['company', 'job', 'luck' as 'job'] },
    ],
    ['a trip has no goingOut tag', { trip: true }],
    ['an errand has no goingOut tag', { needs: ['company', 'errand'] }],
    ['going out or effort asks for moving', { exclusions: ['goingOut'] }],
    [
      'easier text has 111 characters, over 110',
      {
        asks: ['seeing'],
        easier: { helps: ['seeing'], text: 'a'.repeat(111) },
      },
    ],
    [
      'easier why has 91 characters, over 90',
      {
        asks: ['seeing'],
        easier: { helps: ['seeing'], text: 'Hum.', why: 'a'.repeat(91) },
      },
    ],
    [
      'the easier version takes 6 minutes, not 1 to 5',
      {
        asks: ['seeing'],
        easier: { helps: ['seeing'], minutes: 6, text: 'Hum.' },
      },
    ],
    [
      'the easier version helps with nothing the first one asks for',
      { asks: ['seeing'], easier: { helps: ['hearing'], text: 'Hum.' } },
    ],
    ['needs someone, but not company', { needs: undefined }],
    [
      'relies on standing without asking for it',
      { text: 'Stand barefoot on clean grass.' },
    ],
    [
      'the easier version relies on seeing',
      {
        asks: ['seeing'],
        easier: { helps: ['seeing'], text: 'Watch the sky from a chair.' },
      },
    ],
  ])('reports: %s', (problem, overrides) => {
    expect.assertions(1);

    const challenge = make(overrides);

    expect(validate([challenge])).toStrictEqual([
      `${challenge.id}: ${problem}`,
    ]);
  });

  it('reports a repeated id', () => {
    expect.assertions(1);

    expect(
      validate([
        make(),
        make({ text: 'Text someone the first line of a story.' }),
      ]),
    ).toStrictEqual(['social-001: id is used more than once']);
  });

  it('reports the same text in other punctuation or capitals', () => {
    expect.assertions(1);

    expect(
      validate([
        make(),
        make({
          id: 'social-002',
          text: 'ask a friend which song they play, when nobody is home',
        }),
      ]),
    ).toStrictEqual(['social-002: same text as social-001']);
  });

  it('reports text that mostly shares its words with another', () => {
    expect.assertions(1);

    expect(
      validate([
        make(),
        make({
          id: 'social-002',
          text: 'Ask one friend which songs they play when nobody else is home.',
        }),
      ]),
    ).toStrictEqual(['social-002: nearly the same text as social-001']);
  });

  it.each([
    ['Tell a friend about your day.'],
    ['Say what a spoon is for to someone at home.'],
  ])('reports someone in an easier version alone: %s', (text) => {
    expect.assertions(1);

    expect(
      validate([
        { ...other, asks: ['seeing'], easier: { helps: ['seeing'], text } },
      ]),
    ).toStrictEqual(['creative-001: needs someone, but not company']);
  });

  it.each([
    ['Pick the oldest thing within reach, and tell its life story.'],
    ['Draw the views from a window using triangles.'],
  ])('reports an easier version like another one: %s', (text) => {
    expect.assertions(1);

    expect(
      validate([
        {
          ...other,
          ...makeEasier(
            'Pick the oldest thing within reach. How old were you?',
          ),
        },
        make(makeEasier(text)),
      ]),
    ).toHaveLength(1);
  });

  it.each([
    ['alcohol', 'Order a glass of wine you can’t pronounce.'],
    ['alcohol', 'Invent a cocktail and name it after your street.'],
    ['alcohol', 'Get drunk with a friend.'],
    ['drugs', 'Try a new drug.'],
    ['drugs', 'Share a cigarette with someone on a break.'],
    ['fasting or dieting', 'Skip lunch and notice how it feels.'],
    ['fasting or dieting', 'Try fasting until dinner.'],
    ['fasting or dieting', 'Count the calories in your next meal.'],
    ['fasting or dieting', 'Go on a diet for one day.'],
    ['trespassing', 'Trespass somewhere quiet.'],
    ['trespassing', 'Climb over a fence and look back.'],
    ['trespassing', 'Explore an abandoned building.'],
    ['trespassing', 'Sneak into a hotel pool.'],
    ['weapons', 'Hold a gun at a shooting range.'],
    ['weapons', 'Draw your favorite weapon.'],
  ])('flags %s in: %s', (topic, text) => {
    expect.assertions(1);

    expect(validate([make({ text })])).toStrictEqual([
      `social-001: mentions ${topic}`,
    ]);
  });

  it('reads the reason and the easier version too', () => {
    expect.assertions(1);

    expect(
      validate([
        make({ why: 'Better than beer.' }),
        {
          ...other,
          asks: ['moving'],
          easier: { helps: ['moving'], text: 'Do it with a rifle.' },
        },
      ]),
    ).toStrictEqual([
      'social-001: mentions alcohol',
      'creative-001: mentions weapons',
    ]);
  });

  it.each([
    'Hum a tune as fast as you can, then very slowly.',
    'Eat breakfast with your other hand.',
    'Pour a root beer from as high as your elbow.',
    'Tap a wine glass with a spoon and find its note.',
    'Break into song in your own kitchen.',
    'Pull one weed and look at its roots.',
    'Walk every aisle of a drugstore and smell three soaps.',
    'Finish a crossword clue with a stranger.',
    'Sneak a kind note into a library book you return.',
    'Describe the fence you pass most often.',
    'Try the bar of chocolate with the strangest wrapper.',
    'Take one shot of your shadow, and crop it to a shape.',
    'Make a toast with orange juice to a very small win.',
    'Slice an apple across the middle with a knife to find its star.',
    'Begin again with the ginger tea at the back of the shelf.',
  ])('does not flag innocent text: %s', (text) => {
    expect.assertions(1);

    expect(validate([make({ text })])).toStrictEqual([]);
  });
});
