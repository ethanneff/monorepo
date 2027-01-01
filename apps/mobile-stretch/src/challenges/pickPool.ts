import { type Comfort } from '@/types';
import { addDays } from '../rules/days';
import { challenges } from './library';
import { type Challenge, type Choices, type Need, type Season } from './types';
import { canDo } from './version';

const REST_DONE = 90;

/** From this hour on, too little of the day is left for what needs daylight. */
const LIGHT_ENDS = 15;

/** Whether a challenge that needs daylight may still come at this local hour. */
export const isLight = (hour: number): boolean => hour < LIGHT_ENDS;

/**
Whether a challenge has nothing this person left out, finds hard, or doesn't
have. What only some days have counts as missing, unless `extra` names it.
*/
export const isPossible = (
  challenge: Challenge,
  choices: Pick<Choices, 'exclusions' | 'hard' | 'hasJob' | 'isEarly'>,
  extra: Need[] = [],
): boolean => {
  const { exclusions, needs = [] } = challenge;
  const has: Record<Need, boolean> = {
    company: !choices.exclusions.includes('company'),
    daylight: false,
    early: choices.isEarly === true,
    errand: false,
    job: choices.hasJob === true,
  };

  return (
    exclusions.every((tag) => !choices.exclusions.includes(tag)) &&
    needs.every((need) => has[need] || extra.includes(need)) &&
    canDo(challenge, choices.hard)
  );
};

/** Whether the person's own choices still allow a challenge, whatever the time or the day. */
export const suitsChoices = (challenge: Challenge, choices: Choices): boolean =>
  challenge.comfort <= choices.comfort &&
  isPossible(challenge, choices, ['daylight', 'errand']);

export const needsLight = ({ needs }: Challenge): boolean =>
  needs?.includes('daylight') === true;

const seasons: Season[] = ['winter', 'spring', 'summer', 'fall'];

/** Winter is December to March, and summer June to September. */
const getSeason = (day: string): Season => {
  const month = Number(day.slice(5, 7));
  const starts = [4, 6, 10, 12];

  return seasons[starts.filter((start) => month >= start).length % 4];
};

/** Everything someone can do on a day, up to a comfort level. */
export const getPool = (
  choices: Choices,
  today: string,
  {
    extra,
    most = choices.comfort,
  }: {
    /** What this day has that not every day does. */
    extra?: Need[];
    most?: Comfort;
  } = {},
): Challenge[] => {
  const season = getSeason(today);

  return challenges.filter(
    (challenge) =>
      challenge.arrival === undefined &&
      challenge.comfort <= most &&
      (challenge.seasons?.includes(season) ?? true) &&
      isPossible(challenge, choices, extra),
  );
};

/** A finished challenge stays away while its day is this one or later. */
export const getRestStart = (today: string): string =>
  addDays(today, -REST_DONE);
