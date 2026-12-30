import { addDays } from '@/rules/days';
import { getNearWeek } from '@/rules/weeks';
import { formatDate } from '@/ui/formatDay';

/** "This week", "Last week", or "December 7 to 13". The week is its Monday. */
export const formatWeek = (week: string, today: string): string => {
  const near = getNearWeek(week, today);

  if (near) return near;

  const end = addDays(week, 6);
  const isSameYear = week.slice(0, 4) === end.slice(0, 4);
  const isSameMonth = week.slice(0, 7) === end.slice(0, 7);
  const start = formatDate(week, {
    day: 'numeric',
    month: 'long',
    year: isSameYear ? undefined : 'numeric',
  });
  const finish = isSameMonth
    ? String(Number(end.slice(8)))
    : formatDate(end, { day: 'numeric', month: 'long' });
  const isThisYear = isSameYear && end.slice(0, 4) === today.slice(0, 4);

  const range = `${start} to ${finish}`;

  return isThisYear ? range : `${range}, ${end.slice(0, 4)}`;
};
