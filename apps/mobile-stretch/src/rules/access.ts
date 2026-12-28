import type { Subscription } from '@shared/services';

export type Access = { isPlus: boolean; subscription: Subscription };

/** What the store last said about Stretch+, and when. */
export type SavedAccess = {
  checkedAt: number;
  /** The latest time the phone has shown since that answer. */
  seenAt?: number;
  subscription: Subscription;
};

/** How long Stretch+ stays on when the store can't say whether it renewed. */
const GRACE = 3 * 24 * 60 * 60 * 1000;

/** The latest time this phone has shown, so turning it back gains nothing. */
export const getLatestTime = (
  saved: SavedAccess | undefined,
  now: number,
): number => Math.max(now, saved?.seenAt ?? 0);

export const isStillOn = (saved: SavedAccess, now: number): boolean =>
  saved.subscription.isActive &&
  (saved.subscription.endsAt === undefined ||
    // The store can say it is active after the end, so its answer counts too.
    getLatestTime(saved, now) <=
      Math.max(saved.subscription.endsAt, saved.checkedAt) + GRACE);

export const end = (subscription?: Subscription): Subscription => ({
  ...subscription,
  isActive: false,
  isTrial: false,
  willRenew: false,
});

/** Whether someone has Stretch+ now, from the store's last answer. */
export const getAccessAt = (
  saved: SavedAccess | undefined,
  now: number,
): Access =>
  saved && isStillOn(saved, now)
    ? { isPlus: true, subscription: saved.subscription }
    : { isPlus: false, subscription: end(saved?.subscription) };
