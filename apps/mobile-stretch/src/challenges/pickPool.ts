import { type Comfort } from '@/types';
import { addDays } from '../rules/days';
import { challenges } from './library';
import { type Challenge, type Choices } from './types';

const REST_DONE = 90;

/** Whether a challenge has nothing this person left out or doesn't have. */
export const isPossible = (
  { exclusions, needs = [] }: Challenge,
  choices: Pick<Choices, 'exclusions' | 'hasJob' | 'isEarly'>,
): boolean => {
  const has = {
    company: !choices.exclusions.includes('company'),
    early: choices.isEarly === true,
    job: choices.hasJob === true,
  };

  return (
    exclusions.every((tag) => !choices.exclusions.includes(tag)) &&
    needs.every((need) => has[need])
  );
};

const getSeason = (day: string): Challenge['season'] => {
  const month = Number(day.slice(5, 7));

  if (month >= 6 && month <= 9) {
    return 'summer';
  }

  return month === 12 || month <= 3 ? 'winter' : undefined;
};

/** Everything someone can do on a day, up to a comfort level. */
export const getPool = (
  choices: Choices,
  today: string,
  most: Comfort = choices.comfort,
): Challenge[] => {
  const season = getSeason(today);

  return challenges.filter(
    (challenge) =>
      challenge.comfort <= most &&
      (challenge.season === undefined || challenge.season === season) &&
      isPossible(challenge, choices),
  );
};

/** A finished challenge stays away while its day is this one or later. */
export const getRestStart = (today: string): string =>
  addDays(today, -REST_DONE);
