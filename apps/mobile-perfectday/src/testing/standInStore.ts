import {
  type Package,
  type PurchasesProvider,
  type Subscription,
} from '@shared/services';
import { addDays, getDay, getTimeAt, now } from '@shared/time';

type State = 'ended' | 'free' | 'lifetime' | 'offline' | 'plus' | 'trial';

const TRIAL = 28;
const YEAR = 365;

const plans: Package[] = [
  {
    amount: 39.99,
    currency: 'USD',
    id: '$rc_annual',
    period: 'year',
    price: '$39.99',
    title: 'Plus yearly',
    trialDays: TRIAL,
  },
  {
    amount: 9.99,
    currency: 'USD',
    id: '$rc_monthly',
    period: 'month',
    price: '$9.99',
    title: 'Plus monthly',
  },
  {
    amount: 129.99,
    currency: 'USD',
    id: '$rc_lifetime',
    period: 'lifetime',
    price: '$129.99',
    title: 'Plus for good',
  },
];

const inDays = (days: number): number =>
  getTimeAt(addDays(getDay(now()), days), { hour: 12, minute: 0 });

const describe = (state: State): Subscription => {
  const off = { isActive: false, isTrial: false, willRenew: false };
  const on = { isActive: true, isTrial: false, willRenew: true };
  const texts: Record<State, Subscription> = {
    ended: { ...off, endsAt: inDays(-5) },
    free: off,
    lifetime: { ...on, willRenew: false },
    offline: off,
    plus: { ...on, endsAt: inDays(YEAR) },
    trial: { ...on, endsAt: inDays(TRIAL), isTrial: true },
  };

  return texts[state];
};

const bought: Record<string, State> = {
  $rc_annual: 'trial',
  $rc_lifetime: 'lifetime',
  $rc_monthly: 'plus',
};

/** A made-up store for development and tests. It sells at once, and asks nothing. */
export const createStandIn = (): PurchasesProvider & {
  set: (state: State) => void;
} => {
  const listeners = new Set<() => void>();
  const memory: { state: State } = { state: 'free' };

  const set = (state: State): void => {
    memory.state = state;

    for (const listener of listeners) {
      listener();
    }
  };

  const reach = async (): Promise<void> => {
    await Promise.resolve();

    if (memory.state === 'offline') {
      throw new Error('The stand-in store is off');
    }
  };

  return {
    getPackages: async () => {
      await reach();

      return plans;
    },
    getSubscription: async () => {
      await reach();

      return describe(memory.state);
    },
    hasAccess: async () => {
      await reach();

      return describe(memory.state).isActive;
    },
    manage: async () => {
      await reach();
      set('ended');
    },
    onChange: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    purchase: async (id) => {
      await reach();
      set(bought[id]);

      return 'purchased';
    },
    restore: reach,
    set,
  };
};

export const standIn = createStandIn();
