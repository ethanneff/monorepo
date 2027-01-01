import { getWaitingDay, type WaitingDay } from '@/plus/getWaitingDay';
import { isFinished } from '@/rules/entries';
import { type StretchState } from '@/store/types';

type Waiting = WaitingDay & {
  /** Nothing else was done since its last free day. */
  isNews: boolean;
};

/** The day of a journey that waits for Oddquest+, and whether that is new. */
export const getWaiting = (
  state: Pick<StretchState, 'choices' | 'entries' | 'journey' | 'seed'>,
  isPlus: boolean,
): undefined | Waiting => {
  const waiting = isPlus ? undefined : getWaitingDay(state);
  const last = Object.values(state.entries)
    .filter(
      (entry) =>
        isFinished(entry) &&
        (entry.source === 'daily' || entry.source === 'journey'),
    )
    .sort((a, b) => b.day.localeCompare(a.day))
    .at(0);

  return waiting && { ...waiting, isNews: last?.source === 'journey' };
};
