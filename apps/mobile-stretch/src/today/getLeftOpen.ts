import { getLocal } from '@/clock';
import { addDays } from '@/rules/days';
import { getOpenDrafts, selectToday } from '@/store/selectors';
import { type StretchState } from '@/store/types';
import { type Entry } from '@/types';

type LeftOpen = { entry: Entry; hasDraft: boolean };

/** Until this hour, last night's challenge can still be finished from Today. */
const NIGHT_ENDS = 4;

/** An earlier day's challenge that someone may still want to finish. */
export const getLeftOpen = (
  state: Pick<StretchState, 'drafts' | 'entries'>,
  now: number,
): LeftOpen | undefined => {
  const { day: today, hour } = getLocal(now);
  const [draft] = getOpenDrafts(state, today) as (Entry | undefined)[];

  if (draft) {
    return { entry: draft, hasDraft: true };
  }

  if (hour >= NIGHT_ENDS) {
    return undefined;
  }

  const entry = selectToday(state, addDays(today, -1));

  return entry?.status === 'active' ? { entry, hasDraft: false } : undefined;
};
