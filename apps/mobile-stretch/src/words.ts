import { type Challenge } from '@/challenges/types';
import { count } from '@/today/count';

/** The one name of each thing. `count(2, words.restDay)` makes "2 rest days". */
export const words = {
  challenge: 'challenge',
  manage: 'Manage subscription',
  memory: 'memory',
  plus: 'Stretch+',
  restDay: 'rest day',
  restore: 'Restore purchases',
} as const;

/** "10 minutes", or "10 minutes, plus the trip" when people go there specially. */
export const describeMinutes = ({
  minutes,
  trip,
}: Pick<Challenge, 'minutes' | 'trip'>): string =>
  `${count(minutes, 'minute')}${trip ? ', plus the trip' : ''}`;
