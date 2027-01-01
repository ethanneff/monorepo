import { getWeekStart } from '@/rules/days';

export const weekdays = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

/** "Monday", for a day less than a week away. */
export const getWeekday = (day: string): string =>
  weekdays[
    Math.round((Date.parse(day) - Date.parse(getWeekStart(day))) / 86_400_000)
  ];
