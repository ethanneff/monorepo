import { type Subscription } from '@shared/services';
import { type Rows } from '@/types';
import { getBlocks } from './blocks';

/** What the store said last, so the app knows it offline too. */
export type PlusAnswer = {
  checkedAt: number;
  subscription: Subscription;
  /** The day the free time was first seen on this phone. */
  trialSince?: string;
};

const DAY_MS = 24 * 60 * 60 * 1000;
/** A renewal can reach the phone late, and nobody should be locked out for it. */
const LATE_MS = 3 * DAY_MS;
/** The blocks in use that are free. */
const FREE = 1;

export const isPlusOn = (
  answer: PlusAnswer | undefined,
  now: number,
): boolean => {
  if (answer?.subscription.isActive !== true) {
    return false;
  }

  const { endsAt } = answer.subscription;

  return endsAt === undefined || now < endsAt + LATE_MS;
};

/** Whether one more block can start. A paused one leaves its place free. */
export const canStartBlock = (
  state: Pick<Rows, 'blocks'>,
  isPlus: boolean,
): boolean => isPlus || getBlocks(state).length < FREE;

/**
Whether Plus ended with more blocks in use than are free. Without any answer from the
store yet, such as on a new phone, nobody is asked to give one up.
*/
export const mustPick = (
  state: Pick<Rows, 'blocks'> & { plus?: PlusAnswer },
  now: number,
): boolean =>
  state.plus !== undefined &&
  !isPlusOn(state.plus, now) &&
  getBlocks(state).length > FREE;
