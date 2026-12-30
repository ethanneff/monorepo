import { addDays } from '@/rules/days';
import { selectToday } from '@/store/selectors';
import { type Entry } from '@/types';

/** The challenge of the day before `today`, while it is not saved or let go. */
export const findOpenYesterday = (
  entries: Entry[],
  today: string,
): Entry | undefined => {
  const entry = selectToday(
    { entries: Object.fromEntries(entries.map((each) => [each.id, each])) },
    addDays(today, -1),
  );

  return entry?.status === 'active' ? entry : undefined;
};
