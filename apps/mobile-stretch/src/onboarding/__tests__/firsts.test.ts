import { describe, expect, it } from '@jest/globals';
import { type Ability } from '@/challenges/types';
import { type Category, type Comfort } from '@/types';
import { describeChoices, getExample, getFirsts } from '../firsts';
import { toggle } from '../toggle';

const all: Category[] = [
  'adventurous',
  'creative',
  'mindful',
  'reflective',
  'social',
];
const levels: Comfort[] = [1, 2, 3];

describe('getFirsts', () => {
  it('starts with the interests in the order they were tapped', () => {
    expect(
      getFirsts({ exclusions: [], interests: ['social', 'mindful'] }).map(
        ({ category }) => category,
      ),
    ).toStrictEqual([
      'social',
      'mindful',
      'creative',
      'reflective',
      'adventurous',
    ]);
  });

  it('needs nobody else when that was left out', () => {
    expect(
      getFirsts({ exclusions: ['company'], interests: ['social'] })[0].category,
    ).toBe('creative');
  });

  it('takes a minute and suits everyone, whatever was picked', () => {
    const firsts = getFirsts({ exclusions: [], interests: all });

    expect(firsts.map(({ id }) => id)).toStrictEqual(
      all.map((category) => `${category}-001`),
    );
    expect(
      firsts.map(({ comfort, exclusions, minutes }) => ({
        comfort,
        exclusions,
        minutes,
      })),
    ).toStrictEqual(
      all.map(() => ({ comfort: 1, exclusions: [], minutes: 1 })),
    );
  });
});

describe('getExample', () => {
  it('changes with the comfort level and the interests', () => {
    const examples = levels.flatMap((comfort) =>
      all.map((interest) =>
        getExample({ comfort, exclusions: [], interests: [interest] }),
      ),
    );

    expect(new Set(examples.map((example) => example?.id)).size).toBe(15);
    expect(examples.map((example) => example?.category)).toStrictEqual([
      ...all,
      ...all,
      ...all,
    ]);
  });

  it('never shows what was left out', () => {
    const examples = levels.map((comfort) =>
      getExample({
        comfort,
        exclusions: ['goingOut', 'physical', 'spending', 'strangers'],
        interests: ['social'],
      }),
    );

    expect(examples.map((example) => example?.exclusions)).toStrictEqual([
      [],
      [],
      [],
    ]);
  });

  it('never shows what someone’s days don’t have', () => {
    const examples = levels.flatMap((comfort) =>
      all.map((interest) =>
        getExample({ comfort, exclusions: ['company'], interests: [interest] }),
      ),
    );

    expect(examples.map((example) => example?.needs)).toStrictEqual(
      examples.map(() => undefined),
    );
  });
});

const say = (hard: Ability[]) =>
  describeChoices({ comfort: 1, exclusions: [], hard, interests: [] });

describe('describeChoices', () => {
  it('says what comes next in the person’s own terms', () => {
    expect(
      describeChoices({
        comfort: 3,
        exclusions: ['spending', 'strangers'],
        interests: ['creative', 'social', 'mindful'],
      }),
    ).toBe(
      'Next come bold challenges, often creative, social and mindful, sometimes gentler. We’ll leave out talking to strangers and spending money.',
    );
  });

  it('says what happens with what is hard', () => {
    expect(say(['moving'])).toBe(
      'Next come gentle challenges. Anything that needs moving gets changed or left out.',
    );
    expect(say(['standing', 'hearing', 'moving'])).toMatch(
      / needs hearing, moving or standing gets /u,
    );
  });

  it('stays short at the first level, without interests or exclusions', () => {
    expect(describeChoices({ comfort: 1, exclusions: [], interests: [] })).toBe(
      'Next come gentle challenges.',
    );
  });
});

describe('toggle', () => {
  it('adds at the end and removes', () => {
    expect(toggle(['a'], 'b')).toStrictEqual(['a', 'b']);
    expect(toggle(['a', 'b'], 'a')).toStrictEqual(['b']);
  });
});
