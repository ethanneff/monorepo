import type { Subscription } from '@shared/services';
import { getDay } from './days';

/** A payment for Stretch+ that did not open it yet. */
export type Payment = {
  /** Whether the store took it, and only has to say that Stretch+ is on. */
  isPaid?: boolean;
  startedAt: number;
};

/** Long after any store gave up. It never says so to the app. */
const WAIT = 7 * 24 * 60 * 60 * 1000;

/** Whether it can still go through. The clock can have been wrong either way. */
export const isWaiting = ({ startedAt }: Payment, now: number): boolean =>
  Math.abs(now - startedAt) <= WAIT;

export const getLastDay = ({ startedAt }: Payment): string =>
  getDay(startedAt + WAIT);

/** Whether the store's answer is about it: the plan is on, or came and ended. */
export const isSettled = (
  { startedAt }: Payment,
  { endsAt = 0, isActive }: Subscription,
): boolean => isActive || endsAt > startedAt;
