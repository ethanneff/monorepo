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
export const getWeekdays = ({
  id,
  weekdays = getLibraryBlock(id)?.weekdays,
}: Pick<Block, 'id' | 'weekdays'>): number[] | undefined =>
  // Every day is the same as no choice.
  weekdays?.length === 7 ? undefined : weekdays;

/** Daily: 10 days of 14. Others: three weeks of four. */
export const getPace = (block: Pick<Block, 'id' | 'weekdays'>): Pace => {
  const weekdays = getWeekdays(block);

  return weekdays
    ? { enough: weekdays.length * OFTEN, window: WEEKS * 7 }
    : DAILY;
};

/** Comes once or twice a week, like cleaning, so the exact day matters less. */
const isSeldom = (weekdays: number[]): boolean => weekdays.length < OFTEN;

/** Whether a block comes up often enough to lead to the next one. */
export const isRegular = (block: Pick<Block, 'id' | 'weekdays'>): boolean => {
  const weekdays = getWeekdays(block);

  return weekdays === undefined || !isSeldom(weekdays);
};

/**
Whether a block belongs to a day. One for once or twice a week waits after its day
until it is done, so a full Saturday only moves it to Sunday. The others keep to the
days someone picked.
*/
export const isPlanned = (
  state: Pick<Rows, 'steps' | 'ticks'>,
  block: Block,
  day: string,
): boolean => {
  const weekdays = getWeekdays(block);

  if (!weekdays) {
    return true;
  }

  if (!isSeldom(weekdays)) {
    return weekdays.includes(getWeekday(day));
  }

  const monday = getWeekStart(day);
  const wanted = weekdays.filter((weekday) => weekday <= getWeekday(day));
  const done = getDoneDays(state, block.id).filter(
    (earlier) => monday <= earlier && earlier <= day,
  );

  return done.includes(day) || done.length < wanted.length;
};
