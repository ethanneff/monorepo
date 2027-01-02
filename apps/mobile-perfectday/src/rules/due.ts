import { getLocal } from '@shared/time';
import { getLibraryBlock } from '@/library/blocks';
import { type Block, type Clock, type Rows } from '@/types';
import { getBlockDay, getBlocks } from './blocks';
import { getAppDay, getMinutes, toClock } from './day';

const HOUR = 60;
const HALF_HOUR = 30;
const NOON: Clock = { hour: 12, minute: 0 };
const DAY = 24 * HOUR;

/** When a block would remind, for someone who has not picked a time. */
export const getUsualTime = (id: string): Clock =>
  getLibraryBlock(id)?.remindAt ?? NOON;

/** What "start earlier" means: half an hour, or a first time to start at. */
export const getEarlier = ({ id, remindAt }: Block): Clock =>
  remindAt
    ? toClock(Math.max(0, getMinutes(remindAt) - HALF_HOUR))
    : getUsualTime(id);

/** The minutes of the day, since 3 am, that a block is due between. */
const getHours = (block: Block): { from: number; until: number } => {
  const known = getLibraryBlock(block.id);
  const usual = getMinutes({ hour: known?.from ?? 3, minute: 0 });
  // Nobody has to wait for the time they picked themselves.
  const early = block.remindAt
    ? Math.max(0, getMinutes(block.remindAt) - HOUR)
    : usual;
  const until =
    known?.until === undefined
      ? DAY
      : getMinutes({ hour: known.until, minute: 0 });

  return {
    from: known ? Math.min(usual, early) : early,
    until: Math.max(
      until,
      block.remindAt ? getMinutes(block.remindAt) + 3 * HOUR : 0,
    ),
  };
};

/**
The block to do now: the one whose time came last, as long as it isn't done. An
earlier one that was left open waits in My day, so nobody is asked to open the
curtains at night.
*/
export const getDueBlock = (
  state: Pick<Rows, 'blocks' | 'steps' | 'ticks'>,
  now: number,
): Block | undefined => {
  const day = getAppDay(now);
  const minutes = getMinutes(getLocal(now));

  return (
    getBlocks(state)
      .map((block) => ({ block, ...getHours(block) }))
      .filter(
        ({ block, from, until }) =>
          from <= minutes &&
          minutes < until &&
          block.startedOn <= day &&
          getBlockDay(state, block.id, day)?.isDone !== true,
      )
      // Sorting keeps the order of the day among those that came together.
      .sort((a, b) => b.from - a.from)
      .at(0)?.block
  );
};

/** The next block whose time has yet to come today. */
export const getLaterBlock = (
  state: Pick<Rows, 'blocks' | 'steps' | 'ticks'>,
  now: number,
): undefined | { block: Block; from: number } => {
  const day = getAppDay(now);
  const minutes = getMinutes(getLocal(now));

  return getBlocks(state)
    .map((block) => ({ block, from: getHours(block).from }))
    .filter(
      ({ block, from }) =>
        from > minutes && getBlockDay(state, block.id, day)?.isDone !== true,
    )
    .sort((a, b) => a.from - b.from)
    .at(0);
};
