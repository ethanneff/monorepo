import { addDays, getWeekStart } from './days';

/** "This week" or "Last week", or nothing for an earlier one. It is its Monday. */
export const getNearWeek = (
  week: string,
  today: string,
): 'Last week' | 'This week' | undefined => {
  const current = getWeekStart(today);

  if (week === current) {
    return 'This week';
  }

  return week === addDays(current, -7) ? 'Last week' : undefined;
};
