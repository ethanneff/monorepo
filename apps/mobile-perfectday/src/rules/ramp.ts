import { addDays, getWeekStart } from '@shared/time';
import { library, type LibraryBlock } from '@/library/blocks';
import { type Block, type Rows } from '@/types';
import { compareDays, getBlocks, getDoneDays } from './blocks';

/** A block has settled once it was done on 10 of its last 14 days. */
export const ENOUGH = 10;
const WINDOW = 14;
const MOST_LEARNING = 3;

type Source = Pick<Rows, 'blocks' | 'steps' | 'ticks'>;

/** On how many of the last 14 days a block was done, today included. */
export const countLately = (
  state: Source,
  blockId: string,
  today: string,
): number => {
  const from = addDays(today, 1 - WINDOW);

  return getDoneDays(state, blockId).filter(
    (day) => from <= day && day <= today,
  ).length;
};

/** The block that was started last. The next one waits for it. */
export const getNewestBlock = (
  state: Pick<Rows, 'blocks'>,
): Block | undefined =>
  getBlocks(state)
    .sort((a, b) => compareDays(a.startedOn, b.startedOn))
    .at(-1);

/** Whether it is time for one more block. */
export const isBlockOffered = (
  state: Pick<Rows, 'profiles'> & Source,
  today: string,
): boolean => {
  const blocks = getBlocks(state);
  const newest = getNewestBlock(state);

  const isReady =
    newest?.state === 'learned' &&
    blocks.filter((block) => block.state === 'learning').length <
      MOST_LEARNING &&
    Object.values(state.profiles).every(
      ({ nextBlockFrom = '' }) => nextBlockFrom <= today,
    );

  // Someone who removed everything can always begin again.
  return newest === undefined || isReady;
};

/** The library's blocks that this person isn't using. */
export const getBlocksLeft = ({
  blocks,
}: Pick<Rows, 'blocks'>): LibraryBlock[] =>
  library.filter(
    ({ id }) => !Object.hasOwn(blocks, id) || blocks[id].state === 'removed',
  );

/** Whether this week's one new step is still to be had. */
export const canAdd = (addedOn: string | undefined, today: string): boolean =>
  addedOn === undefined || getWeekStart(addedOn) < getWeekStart(today);
