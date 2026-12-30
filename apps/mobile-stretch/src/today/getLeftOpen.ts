import { getDay } from '@/rules/days';
import { hasDraft } from '@/store/entries';
import { getOpenDrafts } from '@/store/selectors';
import { type StretchState } from '@/store/types';
import { type Entry } from '@/types';
import { findOpenYesterday } from './findOpenYesterday';

type LeftOpen = { entry: Entry; hasDraft: boolean };

/**
What someone may still want to finish: yesterday's challenge until today ends, as
saving it can keep a run, and then what was begun on any day before.
*/
export const getLeftOpen = (
  state: Pick<StretchState, 'drafts' | 'entries'>,
  now: number,
): LeftOpen | undefined => {
  const today = getDay(now);
  const yesterday = findOpenYesterday(Object.values(state.entries), today);

  if (yesterday) {
    return { entry: yesterday, hasDraft: hasDraft(state, yesterday.id) };
  }

  const [draft] = getOpenDrafts(state, today) as (Entry | undefined)[];

  return draft && { entry: draft, hasDraft: true };
};
