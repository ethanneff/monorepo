import { OfflineError, type Subscription } from '@shared/services';
import { now } from '@shared/time';
import {
  type Access,
  end,
  getAccessAt,
  getLatestTime,
  isStillOn,
  type SavedAccess,
} from '@/rules/access';
import { isSettled } from '@/rules/payment';
import { services } from '@/services';
import { useStretch } from '@/store/store';

type Saved = SavedAccess | undefined;

const turns = { answered: 0, started: 0 };

/** Whether the store only repeated what it had saved on the phone. */
const isCopy = (saved: Saved, { answeredAt }: Subscription): boolean =>
  answeredAt !== undefined && answeredAt === saved?.subscription.answeredAt;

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

const ask = async (): Promise<Subscription> => {
  const subscription = await services.purchases.getSubscription('premium');
  const { access } = useStretch.getState();

  // The time ran out, so a saved yes is not enough.
  return access &&
    subscription.isActive &&
    isCopy(access, subscription) &&
    !isStillOn({ ...access, subscription }, now())
    ? services.purchases.getSubscription('premium', { skipSaved: true })
    : subscription;
};

/**
Asks the store about Oddquest+ again. Never rejects: without an answer, the last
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

    const { access, payment } = useStretch.getState();
    const subscription = keepTrial(access, answer);

    useStretch.setState({
      access:
        access && isCopy(access, subscription)
          ? { ...access, seenAt: getLatestTime(access, now()), subscription }
          : { checkedAt: now(), seenAt: now(), subscription },
      payment:
        payment && isSettled(payment, subscription) ? undefined : payment,
    });
  } catch (error) {
    const { access } = useStretch.getState();

    if (access) {
      const seen = { ...access, seenAt: getLatestTime(access, now()) };

      useStretch.setState({
        access: isStillOn(seen, now())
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

export const getAccess = (): Access =>
  getAccessAt(useStretch.getState().access, now());

/** Whether this person has Oddquest+, from the store's last answer. */
export const useAccess = (): Access =>
  getAccessAt(
    useStretch(({ access }) => access),
    now(),
  );
