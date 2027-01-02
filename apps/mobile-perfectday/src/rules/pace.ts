import { getWeekStart } from '@shared/time';
import { getLibraryBlock } from '@/library/blocks';
import { type Block, type Rows } from '@/types';
import { getDoneDays } from './blocks';
import { getWeekday } from './day';

/** How often a block has to be done, in how many days, to have settled. */
type Pace = { enough: number; window: number };

const DAILY: Pace = { enough: 10, window: 14 };
const WEEKS = 4;
const OFTEN = 3;

/** The days of the week a block comes up, or none for every day. */
export const getWeekdays = (blockId: string): number[] | undefined =>
  getLibraryBlock(blockId)?.weekdays;

/** Daily: 10 days of 14. Others: three weeks of four. */
export const getPace = (blockId: string): Pace => {
  const weekdays = getWeekdays(blockId);

  return weekdays
    ? { enough: weekdays.length * OFTEN, window: WEEKS * 7 }
    : DAILY;
};

/**
Whether a block belongs to a day. One that is not for every day waits after its day
until it is done, so a full Saturday only moves it to Sunday.
*/
export const isPlanned = (
  state: Pick<Rows, 'steps' | 'ticks'>,
  { id }: Block,
  day: string,
): boolean => {
  const weekdays = getWeekdays(id);

  if (!weekdays) {
    return true;
  }

  const monday = getWeekStart(day);
  const wanted = weekdays.filter((weekday) => weekday <= getWeekday(day));
  const done = getDoneDays(state, id).filter(
    (earlier) => monday <= earlier && earlier <= day,
  );

  return done.includes(day) || done.length < wanted.length;
};
