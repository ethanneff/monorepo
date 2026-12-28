import { addDays, getWeekStart } from '@/rules/days';
import { selectRecapDue } from '@/store/selectors';
import { type Pace, type StretchState } from '@/store/types';

/** The last week that is ready to look back on, seen or not. */
export const getLatestWeek = (
  state: StretchState,
  now: number,
): string | undefined =>
  selectRecapDue({ ...state, recapWeek: undefined }, now);

/** How fast someone said a week went, in its recap. */
export const findAnswer = (paces: Pace[], week: string): Pace | undefined => {
  const end = addDays(week, 6);

  return paces.find(
    ({ day, isAnswer }, index) => day === end && (index > 0 || isAnswer),
  );
};

/**
"This week", "Last week", or "That week". A recap can open on the Sunday that
ends its week, when "last week" would be the one before.
*/
export const getWeekName = (week: string, today: string): string => {
  const current = getWeekStart(today);

  if (week === current) return 'This week';

  return week === addDays(current, -7) ? 'Last week' : 'That week';
};

export const getQuestion = (week: string, today: string): string =>
  `How fast did ${getWeekName(week, today).toLowerCase()} go by?`;
