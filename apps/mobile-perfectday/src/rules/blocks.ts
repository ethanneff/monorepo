import { type Block, type Rows, type Step, type Tick } from '@/types';

/** Sorts days, oldest first. */
export const compareDays = (a: string, b: string): number => a.localeCompare(b);

export const byPosition = (
  a: { id: string; position: number },
  b: { id: string; position: number },
): number => a.position - b.position || (a.id < b.id ? -1 : 1);

/** The blocks in use, in the order of the day. */
export const getBlocks = ({ blocks }: Pick<Rows, 'blocks'>): Block[] =>
  Object.values(blocks)
    .filter(({ state }) => state === 'learned' || state === 'learning')
    .sort(byPosition);

export const getSteps = (
  { steps }: Pick<Rows, 'steps'>,
  blockId: string,
  state: Step['state'] = 'active',
): Step[] =>
  Object.values(steps)
    .filter((step) => step.blockId === blockId && step.state === state)
    .sort(byPosition);

export const getTickKey = (day: string, stepId: string): string =>
  `${day} ${stepId}`;

/** How one block went on one day it was started. */
export type BlockDay = { isDone: boolean; isStarted: boolean; ticks: Tick[] };

type Source = Pick<Rows, 'steps' | 'ticks'>;

const last: { days?: Map<string, Map<string, BlockDay>>; source?: Source } = {};

const isDoneDay = (ticks: Tick[]): boolean => {
  const core = ticks.filter(({ wasCore }) => wasCore);

  return core.length > 0
    ? core.every(({ isDone }) => isDone)
    : ticks.some(({ isDone }) => isDone);
};

const sortTicks = ({ steps, ticks }: Source) => {
  const days = new Map<string, Map<string, BlockDay>>();

  for (const tick of Object.values(ticks)) {
    const blockId = Object.hasOwn(steps, tick.stepId)
      ? steps[tick.stepId].blockId
      : undefined;

    if (blockId === undefined) {
      continue;
    }

    const block = days.get(blockId) ?? new Map<string, BlockDay>();
    const day = block.get(tick.day) ?? {
      isDone: false,
      isStarted: false,
      ticks: [],
    };

    day.ticks.push(tick);
    block.set(tick.day, day);
    days.set(blockId, block);
  }

  for (const block of days.values()) {
    for (const day of block.values()) {
      day.isDone = isDoneDay(day.ticks);
      day.isStarted = day.ticks.some(({ isDone }) => isDone);
    }
  }

  return days;
};

/**
Each day of each block, by the block's ID. Many screens ask while nothing changes,
so the last answer is kept.
*/
export const getDays = (state: Source): Map<string, Map<string, BlockDay>> => {
  const { days, source } = last;

  if (days && source?.steps === state.steps && source.ticks === state.ticks) {
    return days;
  }

  const sorted = sortTicks(state);

  last.days = sorted;
  last.source = { steps: state.steps, ticks: state.ticks };

  return sorted;
};

export const getBlockDay = (
  state: Source,
  blockId: string,
  day: string,
): BlockDay | undefined => getDays(state).get(blockId)?.get(day);

/** The days a block was done on, or any block, oldest first. */
export const getDoneDays = (state: Source, blockId?: string): string[] =>
  Array.from(getDays(state), ([id, days]) =>
    blockId === undefined || id === blockId
      ? Array.from(days, ([day, { isDone }]) => (isDone ? day : '')).filter(
          (day) => day !== '',
        )
      : [],
  )
    .flat()
    .sort(compareDays);
