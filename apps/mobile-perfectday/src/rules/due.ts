import { getLocal } from '@shared/time';
import { getLibraryBlock, library } from '@/library/blocks';
import { type LibraryBlock } from '@/library/types';
import { type Block, type Clock, type Rows } from '@/types';
import { byPosition, getBlockDay, getBlocks } from './blocks';
import { getAppDay, getMinutes, toClock } from './day';
import { getFirstDay } from './misses';
import { isPlanned } from './pace';

const HOUR = 60;
const HALF_HOUR = 30;
const RECENT = 3 * HOUR;
const NOON: Clock = { hour: 12, minute: 0 };
const DAY = 24 * HOUR;

/** The block to begin with at this time of the day. */
export const getFirstBlock = (now: number): LibraryBlock =>
  library.find(
    ({ until }) =>
      until === undefined ||
      getMinutes(getLocal(now)) < getMinutes({ hour: until, minute: 0 }),
  ) ?? library[0];

/** When a block would remind, for someone who has not picked a time. */
export const getUsualTime = (id: string): Clock =>
  getLibraryBlock(id)?.remindAt ?? NOON;

/** What "start earlier" means: half an hour, or a first time to start at. */
export const getEarlier = ({ id, remindAt }: Block): Clock =>
  remindAt
    ? toClock(Math.max(0, getMinutes(remindAt) - HALF_HOUR))
    : getUsualTime(id);

/** The minutes of the day, since 3 am, that a block is due between. */
const getHours = (
  block: Block,
  isFirstDay: boolean,
): { from: number; until: number } => {
  // Whoever has just begun gets what they chose, at any time of the day.
  if (isFirstDay) {
    return { from: 0, until: DAY };
  }

  const known = getLibraryBlock(block.id);
  // A block stands at its time of the day, so nobody waits for the one they picked.
  const early = Math.max(0, block.position - HOUR);
  // The library's hours hold as long as the block stands where the library put it.
  const isMoved = block.position !== getMinutes(getUsualTime(block.id));
  const usual =
    known && !isMoved ? getMinutes({ hour: known.from, minute: 0 }) : early;
  const until =
    (isMoved && !block.remindAt) || known?.until === undefined
      ? DAY
      : getMinutes({ hour: known.until, minute: 0 });

  return {
    from: block.remindAt ? Math.min(usual, early) : usual,
    until: Math.max(
      until,
      block.remindAt ? getMinutes(block.remindAt) + 3 * HOUR : 0,
    ),
  };
};

type Source = Pick<Rows, 'blocks' | 'steps' | 'ticks'>;

const listHours = (state: Source, day: string) => {
  const first = getFirstDay(state);

  return getBlocks(state)
    .filter((block) => isPlanned(state, block, day))
    .map((block, index) => ({
      block,
      ...getHours(block, index === 0 && first === day),
    }));
};

/**
The block to do now: the first open one in the order of the day, of those whose time
was in the last three hours or comes up. So teeth come before winding down. What was
left open for longer waits, and nobody is asked to open the curtains at night.
*/
export const getDueBlock = (state: Source, now: number): Block | undefined => {
  const day = getAppDay(now);
  const minutes = getMinutes(getLocal(now));
  const open = listHours(state, day)
    .filter(
      ({ block, from, until }) =>
        from <= minutes &&
        minutes < until &&
        block.startedOn <= day &&
        getBlockDay(state, block.id, day)?.isDone !== true,
    )
    .map(({ block }) => block)
    .sort(byPosition);

  return (
    open.find(({ position }) => minutes < position + RECENT) ?? open.at(-1)
  );
};

/** The next block whose time has yet to come today. */
export const getLaterBlock = (
  state: Source,
  now: number,
): undefined | { block: Block; from: number } => {
  const day = getAppDay(now);
  const minutes = getMinutes(getLocal(now));

  return listHours(state, day)
    .filter(
      ({ block, from }) =>
        from > minutes && getBlockDay(state, block.id, day)?.isDone !== true,
    )
    .sort((a, b) => a.from - b.from)
    .at(0);
};
