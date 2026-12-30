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

  it('has an extra on nearly every day of the year with everything left out', () => {
    expect.assertions(2);

    const { missingExtras, repeatedDays } = spendYear({
      answer: makeMood(),
      comfort: 1,
      exclusions: everything,
      favorite: 'again',
    });

    expect(repeatedDays).toBe(0);
    expect(missingExtras).toBeLessThan(0.1 * 3 * 365);
  });

  it('repeats nothing for someone who takes the next level up', () => {
    expect.assertions(1);

    expect(
      spendYear({ answer: makeMood(), comfort: 1, favorite: 'bolder' }),
    ).toStrictEqual({ missingExtras: 0, repeatedDays: 0, repeatedExtras: 0 });
  });
});
