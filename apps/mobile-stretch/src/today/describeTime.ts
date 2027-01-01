import { type Ability, type Challenge } from '@/challenges/types';
import { getVersion, needsEasier } from '@/challenges/version';
import { describeMinutes } from '@/words';

/** How long one of these challenges takes, before it is clear which one comes. */
export const describeTime = (
  challenges: Challenge[],
  hard?: Ability[],
): string => {
  const versions = challenges
    .map((challenge) => getVersion(challenge, needsEasier(challenge, hard)))
    .sort((a, b) => a.minutes - b.minutes);
  const first = versions.at(0);
  const last = versions.at(-1);

  if (!first || !last) {
    return '';
  }

  if (first.minutes === last.minutes && first.trip === last.trip) {
    return `About ${describeMinutes(first)}`;
  }

  const time = describeMinutes({ minutes: last.minutes });
  const start = first.minutes === last.minutes ? '' : `${first.minutes} to `;
  const trip = (first.trip ?? last.trip) ? ', maybe plus a trip' : '';

  return `About ${start}${time}${trip}`;
};
