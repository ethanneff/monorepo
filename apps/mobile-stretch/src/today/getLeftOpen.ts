import { addDays, getDay } from '@/rules/days';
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
  const [draft] = getOpenDrafts(state) as (Entry | undefined)[];

  if (draft) {
    return { entry: draft, hasDraft: true };
  }

  if (new Date(now).getHours() >= NIGHT_ENDS) {
    return undefined;
  }

  const entry = selectToday(state, addDays(getDay(now), -1));

  return entry?.status === 'active' ? { entry, hasDraft: false } : undefined;
};
