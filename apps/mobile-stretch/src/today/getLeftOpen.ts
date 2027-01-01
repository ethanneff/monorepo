import { getDay } from '@/rules/days';
import { isFinished } from '@/rules/entries';
import { findDraft, hasDraft } from '@/store/entries';
import { getOpenDrafts } from '@/store/selectors';
import { type StretchState } from '@/store/types';
import { type Entry } from '@/types';
import { findOpenYesterday, isRepeated } from './findOpenYesterday';
import { getRunAtStake } from './getRunAtStake';

export type LeftOpen = {
  entry: Entry;
  hasDraft: boolean;
  /** Whether today's is the same day of the same journey. */
  isRepeat: boolean;
  /** How many days in a row end unless this is saved today. */
  runAtStake: number;
};

/**
What someone may still want to finish: yesterday's challenge until today ends, as
saving it adds a day, and then what was begun on any day before.
*/
export const getLeftOpen = (
  state: Pick<StretchState, 'drafts' | 'entries'>,
  now: number,
): LeftOpen | undefined => {
  const today = getDay(now);
  const entries = Object.values(state.entries);
  const entry = findOpenYesterday(entries, today);

  if (entry) {
    const isWritten = hasDraft(state, entry.id);
    const isBegun = findDraft(state, entry.id) !== undefined;
    const isRepeat = isRepeated(entries, entry, today);
    const runAtStake = getRunAtStake(entries, today);
    const isCounted = entries.some(
      (other) => other.day === entry.day && isFinished(other),
    );
    // The same challenge is not asked for twice, and a day that counts is done.
    const isWanted = isRepeat ? runAtStake > 0 : isBegun || !isCounted;

    if (isWritten || isWanted) {
      return { entry, hasDraft: isWritten, isRepeat, runAtStake };
    }
  }

  const [draft] = getOpenDrafts(state, today) as (Entry | undefined)[];

  return (
    draft && { entry: draft, hasDraft: true, isRepeat: false, runAtStake: 0 }
  );
};
