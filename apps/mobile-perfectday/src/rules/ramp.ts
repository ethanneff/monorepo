import { addDays, getWeekStart } from '@shared/time';
import { library } from '@/library/blocks';
import { type LibraryBlock } from '@/library/types';
import { type Block, type Rows } from '@/types';
import { compareDays, getBlocks, getDoneDays } from './blocks';
import { countDays } from './day';
import { getPace, getWeekdays } from './pace';

export const MOST_LEARNING = 3;

type Source = Pick<Rows, 'blocks' | 'steps' | 'ticks'>;

/** On how many of the last days that matter a block was done, today included. */
export const countLately = (
  state: Source,
  blockId: string,
  today: string,
): number => {
  const from = addDays(today, 1 - getPace(state.blocks[blockId]).window);

  return getDoneDays(state, blockId).filter(
    (day) => from <= day && day <= today,
  ).length;
};

export const countLearning = (state: Pick<Rows, 'blocks'>): number =>
  getBlocks(state).filter(({ state: stage }) => stage === 'learning').length;

/** Whether a block was ever done often enough. It stays learned from then on. */
export const hasSettled = (state: Source, blockId: string): boolean => {
  const days = getDoneDays(state, blockId);
  const { enough, window } = getPace(state.blocks[blockId]);

  return days.some(
    (day, index) =>
      index >= enough - 1 && countDays(days[index + 1 - enough], day) < window,
  );
};

/**
The daily block that was started last. The next one waits for it. A weekly one would
hold everything up for a month.
*/
export const getNewestBlock = (
  state: Pick<Rows, 'blocks'>,
): Block | undefined =>
  getBlocks(state)
    .filter((block) => getWeekdays(block) === undefined)
    .sort((a, b) => compareDays(a.startedOn, b.startedOn))
    .at(-1);

/** Whether this week's one addition is still to be had. */
export const canAdd = (addedOn: string | undefined, today: string): boolean =>
  addedOn === undefined || getWeekStart(addedOn) < getWeekStart(today);

/** Whether it is time for one more block. It is this week's one addition too. */
export const isBlockOffered = (
  state: Pick<Rows, 'profiles'> & Source & { addedOn?: string },
  today: string,
): boolean => {
  const newest = getNewestBlock(state);
  const isReady =
    newest?.state === 'learned' &&
    canAdd(state.addedOn, today) &&
    countLearning(state) < MOST_LEARNING &&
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
