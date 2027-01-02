import { type Rows } from '@/types';
import { getBlockDay, getDoneDays } from './blocks';
import { getAppDay } from './day';
import { getDueBlock } from './due';
import { isComingBack } from './misses';

export type Mood = 'calm' | 'happy' | 'need' | 'sad';

/** How the pet feels. One ticked step is enough to end the sad mood. */
export const getMood = (
  state: Pick<Rows, 'blocks' | 'steps' | 'ticks'>,
  now: number,
): Mood => {
  if (isComingBack(state, now)) {
    return 'sad';
  }

  const due = getDueBlock(state, now);
  const today = getAppDay(now);

  if (due) {
    return getBlockDay(state, due.id, today)?.isStarted === true
      ? 'calm'
      : 'need';
  }

  return getDoneDays(state).at(-1) === today ? 'happy' : 'calm';
};
