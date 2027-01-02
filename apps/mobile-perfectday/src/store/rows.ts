import { now } from '@shared/time';
import { getLibraryBlock } from '@/library/blocks';
import { getSteps, getTickKey } from '@/rules/blocks';
import { getAppDay, getMinutes } from '@/rules/day';
import { getUsualTime } from '@/rules/due';
import { type Block, type Clock, type Step } from '@/types';
import { getKey, type State, type Table } from './state';

/** Steps stand this far apart, so one can move without the others. */
export const GAP = 10;
/** The first places where a day begins are this far ahead of UTC. */
const FIRST_ZONE = 14 * 60 * 60 * 1000;

/**
Remembers that the account lacks this change. Without an account there is nothing to
catch up with: signing in lists everything by itself.
*/
const queue = (state: State, key: string, updatedAt: number): void => {
  if (state.owner !== undefined) {
    state.unsent[key] = updatedAt;
  }
};

/** Gives a changed row a later time than it had, even if the clock went back. */
export const touch = (state: State, table: Table, id: string): void => {
  const row: { updatedAt: number } = state[table][id];

  row.updatedAt = Math.max(now(), row.updatedAt + 1);
  queue(state, getKey(table, id), row.updatedAt);
};

/** When a row last changed, or 0 for a new one. */
export const getTime = (state: State, table: Table, id: string): number =>
  Object.hasOwn(state[table], id) ? state[table][id].updatedAt : 0;

/** Blocks stand in the order of the day, so their place is their time. */
export const getPlace = (id: string, remindAt?: Clock): number =>
  getMinutes(remindAt ?? getUsualTime(id));

export const putStep = (state: State, step: Omit<Step, 'updatedAt'>): void => {
  state.steps[step.id] = {
    ...step,
    updatedAt: getTime(state, 'steps', step.id),
  };
  touch(state, 'steps', step.id);
};

export const putBlock = (
  state: State,
  block: Omit<Block, 'position' | 'startedOn' | 'state' | 'updatedAt'>,
): void => {
  state.blocks[block.id] = {
    ...block,
    position: getPlace(block.id, block.remindAt),
    startedOn: getAppDay(now()),
    state: 'learning',
    updatedAt: getTime(state, 'blocks', block.id),
  };
  touch(state, 'blocks', block.id);
};

/** Takes a block from the library. Its core steps start, the others wait. */
export const putLibraryBlock = (state: State, id: string): void => {
  const steps = getLibraryBlock(id)?.steps ?? [];

  if (steps.length === 0) {
    return;
  }

  putBlock(state, { id });

  for (const [index, { id: stepId, isCore }] of steps.entries()) {
    putStep(state, {
      blockId: id,
      id: stepId,
      isCore,
      position: index * GAP,
      state: isCore ? 'active' : 'waiting',
    });
  }
};

export const getLastPlace = (state: State, blockId: string): number =>
  Math.max(
    0,
    ...Object.values(state.steps)
      .filter((step) => step.blockId === blockId)
      .map(({ position }) => position + GAP),
  );

/** A block without a step that counts could never be done. */
export const keepCore = (state: State, blockId: string): void => {
  const steps = getSteps(state, blockId);

  if (steps.length === 0 || steps.some(({ isCore }) => isCore)) {
    return;
  }

  state.steps[steps[0].id].isCore = true;
  touch(state, 'steps', steps[0].id);
};

/**
Lets today be finished without a step that is no longer needed. What was ticked,
and every day before, stays as it was.
*/
export const releaseToday = (state: State, id: string): void => {
  const key = getTickKey(getAppDay(now()), id);

  if (
    !(Object.hasOwn(state.ticks, key) && state.ticks[key].wasCore) ||
    state.ticks[key].isDone
  ) {
    return;
  }

  state.ticks[key].wasCore = false;
  touch(state, 'ticks', key);
};

/** Takes a step out. Its ticks stay, so past days don't change. */
export const dropStep = (state: State, id: string): void => {
  const step = state.steps[id];

  delete step.name;
  delete step.why;
  step.state = 'removed';
  touch(state, 'steps', id);
  releaseToday(state, id);
};

/**
Saves a row for each step in use, so later changes don't touch this day. The rows
have a time before the day began anywhere on Earth: another phone can have a real
tick by now, and a step that nobody touched here must never win over it.
*/
export const beginDay = (state: State, blockId: string, day: string): void => {
  const began = Date.parse(day) - FIRST_ZONE;
  const fresh = getSteps(state, blockId).filter(
    ({ id }) => !Object.hasOwn(state.ticks, getTickKey(day, id)),
  );

  for (const { id, isCore } of fresh) {
    const key = getTickKey(day, id);

    state.ticks[key] = {
      day,
      isDone: false,
      stepId: id,
      updatedAt: began,
      wasCore: isCore,
    };
    queue(state, getKey('ticks', key), began);
  }
};
