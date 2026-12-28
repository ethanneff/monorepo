import { OfflineError, type Subscription } from '@shared/services';
import { now } from '@/clock';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { type StretchState } from '@/store/types';

type Access = { isPlus: boolean; subscription: Subscription };
type Saved = StretchState['access'];

/** How long Stretch+ stays on when the store can't say whether it renewed. */
const GRACE = 3 * 24 * 60 * 60 * 1000;

const turns = { answered: 0, started: 0 };

/** The latest time this phone has shown, so turning it back gains nothing. */
const getTime = (saved: Saved): number => Math.max(now(), saved?.seenAt ?? 0);

const isStillOn = (saved: NonNullable<Saved>): boolean =>
  saved.subscription.isActive &&
  (saved.subscription.endsAt === undefined ||
    // The store can say it is active after the end, so its answer counts too.
    getTime(saved) <=
      Math.max(saved.subscription.endsAt, saved.checkedAt) + GRACE);

/** Whether the store only repeated what it had saved on the phone. */
const isCopy = (saved: Saved, { answeredAt }: Subscription): boolean =>
  answeredAt !== undefined && answeredAt === saved?.subscription.answeredAt;

const end = (subscription?: Subscription): Subscription => ({
  ...subscription,
  isActive: false,
  isTrial: false,
  willRenew: false,
});

/**
Remembers that what ended was a trial, which the store no longer says. The words
about the end depend on it, and can come after a restart.
*/
const keepTrial = (saved: Saved, next: Subscription): Subscription => {
  const { endsAt, isTrial = false } = saved?.subscription ?? {};

  return isTrial && !next.isActive && next.endsAt === endsAt
    ? { ...next, isTrial }
    : next;
};

const read = (saved: Saved): Access =>
  saved && isStillOn(saved)
    ? { isPlus: true, subscription: saved.subscription }
    : { isPlus: false, subscription: end(saved?.subscription) };

const ask = async (): Promise<Subscription> => {
  const subscription = await services.purchases.getSubscription('premium');
  const { access } = useStretch.getState();

  // The time ran out, so a saved yes is not enough.
  return access &&
    subscription.isActive &&
    isCopy(access, subscription) &&
    !isStillOn({ ...access, subscription })
    ? services.purchases.getSubscription('premium', { skipSaved: true })
    : subscription;
};

/**
Asks the store about Stretch+ again. Never rejects: without an answer, the last
one stands. Call it after a purchase or a restore.
*/
export const refreshAccess = async (): Promise<void> => {
  turns.started += 1;

  const turn = turns.started;

  try {
    const answer = await ask();

    // An older question can be answered after a newer one.
    if (turn < turns.answered) {
      return;
    }

    turns.answered = turn;

    const { access } = useStretch.getState();
    const subscription = keepTrial(access, answer);

    useStretch.setState({
      access:
        access && isCopy(access, subscription)
          ? { ...access, seenAt: getTime(access), subscription }
          : { checkedAt: now(), seenAt: now(), subscription },
    });
  } catch (error) {
    const { access } = useStretch.getState();

    if (access) {
      const seen = { ...access, seenAt: getTime(access) };

      useStretch.setState({
        access: isStillOn(seen)
          ? seen
          : {
              ...seen,
              subscription: keepTrial(seen, end(seen.subscription)),
            },
      });
    }

    if (!(error instanceof OfflineError)) {
      services.errors.capture(error);
    }
  }
};

export const getAccess = (): Access => read(useStretch.getState().access);

/** Whether this person has Stretch+, from the store's last answer. */
export const useAccess = (): Access => read(useStretch(({ access }) => access));
