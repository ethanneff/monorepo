import { addDays, getWeekStart } from '@/rules/days';

const format = (day: string, parts: Intl.DateTimeFormatOptions): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    ...parts,
  });

/** "This week", "Last week", or "December 7 to 13". The week is its Monday. */
export const formatWeek = (week: string, today: string): string => {
  const current = getWeekStart(today);

  if (week === current) return 'This week';
  if (week === addDays(current, -7)) return 'Last week';

  const end = addDays(week, 6);
  const isSameYear = week.slice(0, 4) === end.slice(0, 4);
  const isSameMonth = week.slice(0, 7) === end.slice(0, 7);
  const start = format(week, {
    day: 'numeric',
    month: 'long',
    year: isSameYear ? undefined : 'numeric',
  });
  const finish = isSameMonth
    ? String(Number(end.slice(8)))
    : format(end, { day: 'numeric', month: 'long' });
  const isThisYear = isSameYear && end.slice(0, 4) === today.slice(0, 4);

  const range = `${start} to ${finish}`;

  return isThisYear ? range : `${range}, ${end.slice(0, 4)}`;
};
