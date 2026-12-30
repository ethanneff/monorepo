import { now } from '@/clock';
import { getDay } from '@/rules/days';

/** A day in words, with the parts asked for. */
export const formatDate = (
  day: string,
  parts: Intl.DateTimeFormatOptions,
): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    ...parts,
  });

/** "Tuesday, December 28", or "December 28, 2025" in another year. */
export const formatDay = (day: string): string => {
  const isThisYear = day.slice(0, 4) === getDay(now()).slice(0, 4);

  return formatDate(day, {
    day: 'numeric',
    month: 'long',
    ...(isThisYear ? { weekday: 'long' } : { year: 'numeric' }),
  });
};
