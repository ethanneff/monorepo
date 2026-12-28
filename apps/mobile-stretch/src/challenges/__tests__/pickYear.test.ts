import { describe, expect, it } from '@jest/globals';
import { type Exclusion } from '@/types';
import { makeMood, spendYear } from '../simulate';

const everything: Exclusion[] = [
  'company',
  'goingOut',
  'physical',
  'spending',
  'strangers',
];

const never = (): undefined => undefined;

describe('a year on Gentle with three extras a day', () => {
  it.each([
    ['nothing left out', { answer: makeMood() }],
    ['everything left out', { answer: makeMood(), exclusions: everything }],
    ['no answers', { answer: never }],
  ])(
    'never runs out, and keeps the daily challenge new, with %s',
    (_name, person) => {
      expect.assertions(1);

      expect(
        spendYear({ comfort: 1, favorite: 'again', ...person }),
      ).toMatchObject({ missingExtras: 0, repeatedDays: 0 });
    },
  );

  it('repeats nothing for someone who takes the next level up', () => {
    expect.assertions(1);

    expect(
      spendYear({ answer: makeMood(), comfort: 1, favorite: 'bolder' }),
    ).toStrictEqual({ missingExtras: 0, repeatedDays: 0, repeatedExtras: 0 });
  });
});
