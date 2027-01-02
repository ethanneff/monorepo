import { addDays } from '@shared/time';
import { selectToday } from '@/store/selectors';
import { type Entry } from '@/types';

const findMain = (entries: Entry[], day: string): Entry | undefined =>
  selectToday(
    { entries: Object.fromEntries(entries.map((each) => [each.id, each])) },
    day,
  );

/** The challenge of the day before `today`, while it is not saved or let go. */
export const findOpenYesterday = (
  entries: Entry[],
  today: string,
): Entry | undefined => {
  const entry = findMain(entries, addDays(today, -1));

  return entry?.status === 'active' ? entry : undefined;
};

/** Whether today's is the same day of the same journey as this one. */
export const isRepeated = (
  entries: Entry[],
  { challengeId, journeyId, source }: Entry,
  today: string,
): boolean => {
  const now = findMain(entries, today);

  return (
    source === 'journey' &&
    now?.source === 'journey' &&
    now.journeyId === journeyId &&
    now.challengeId === challengeId
  );
};
