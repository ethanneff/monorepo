import { type Subscription } from '@shared/services';
import { now } from '@/clock';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { type StretchState } from '@/store/types';

type Access = { isPlus: boolean; subscription: Subscription };
type Saved = StretchState['access'];

/** How long Stretch+ stays on when the store can't say whether it renewed. */
const GRACE = 3 * 24 * 60 * 60 * 1000;

const turns = { answered: 0, started: 0 };

const isStillOn = ({ checkedAt, subscription }: NonNullable<Saved>): boolean =>
  subscription.isActive &&
  (subscription.endsAt === undefined ||
    // The store can say it is active after the end, so its answer counts too.
    now() <= Math.max(subscription.endsAt, checkedAt) + GRACE);

const end = (subscription?: Subscription): Subscription => ({
  ...subscription,
  isActive: false,
  isTrial: false,
  willRenew: false,
});

const read = (saved: Saved): Access =>
  saved && isStillOn(saved)
    ? { isPlus: true, subscription: saved.subscription }
    : { isPlus: false, subscription: end(saved?.subscription) };

/**
Asks the store about Stretch+ again. Never rejects: without an answer, the last
one stands. Call it after a purchase or a restore.
*/
export const refreshAccess = async (): Promise<void> => {
  turns.started += 1;

  const turn = turns.started;

  try {
    const subscription = await services.purchases.getSubscription('premium');

    // An older question can be answered after a newer one.
    if (turn < turns.answered) {
      return;
    }

    turns.answered = turn;
    useStretch.setState({ access: { checkedAt: now(), subscription } });
  } catch {
    const { access } = useStretch.getState();

    if (access?.subscription.isActive && !isStillOn(access)) {
      useStretch.setState({
        access: { ...access, subscription: end(access.subscription) },
      });
    }
  }
};

export const getAccess = (): Access => read(useStretch.getState().access);

/** Whether this person has Stretch+, from the store's last answer. */
export const useAccess = (): Access => read(useStretch(({ access }) => access));
