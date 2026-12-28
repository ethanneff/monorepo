import { now } from '@/clock';
import { getDay } from '@/rules/days';

/** "Tuesday, December 28", or "December 28, 2025" in another year. */
export const formatDay = (day: string): string => {
  const isThisYear = day.slice(0, 4) === getDay(now()).slice(0, 4);

  return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
    ...(isThisYear ? { weekday: 'long' } : { year: 'numeric' }),
  });
};
