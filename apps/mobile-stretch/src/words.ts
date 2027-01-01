import { type Challenge } from '@/challenges/types';
import { count } from '@/today/count';

/** The one name of each thing. */
export const words = {
  manage: 'Manage subscription',
  plus: 'Oddquest+',
  restore: 'Restore purchases',
} as const;

/** "10 minutes", or "10 minutes, plus the trip" when people go there specially. */
export const describeMinutes = ({
  minutes,
  trip,
}: Pick<Challenge, 'minutes' | 'trip'>): string =>
  `${count(minutes, 'minute')}${trip ? ', plus the trip' : ''}`;
