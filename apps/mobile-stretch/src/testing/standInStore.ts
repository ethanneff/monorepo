import {
  OfflineError,
  type Package,
  type PurchasesProvider,
  type Subscription,
} from '@shared/services';
import { now } from '@shared/time';
import { type StandIn } from './types';

export type Saved = {
  /** When a cancelled plan stops, if it was cancelled here. */
  endsAt?: number;
  isTrial?: boolean;
  plan: Plan;
  since: number;
  state: StandIn;
};

type Options = {
  /** Asks the person to confirm, as the payment sheet does. */
  ask?: (question: string, yes: string) => Promise<boolean>;
  load?: () => Saved | undefined;
  save?: (saved: Saved) => void;
};

type Plan = '$rc_annual' | '$rc_monthly';

const TRIAL_DAYS = 14;
const CANCELLED_DAYS = 5;
/** How long the store leaves Oddquest+ on, and how long it tries the card. */
const GRACE_DAYS = 16;
const RETRY_DAYS = 60;

const year: Package = {
  amount: 39.99,
  currency: 'USD',
  id: '$rc_annual',
  period: 'year',
  price: '$39.99',
  title: 'Oddquest+ yearly',
};

const month: Package = {
  amount: 9.99,
  currency: 'USD',
  id: '$rc_monthly',
  period: 'month',
  price: '$9.99',
  title: 'Oddquest+ monthly',
};

const none: Subscription = {
  isActive: false,
  isTrial: false,
  willRenew: false,
};

const addDays = (time: number, days: number): number => {
  const date = new Date(time);

  date.setDate(date.getDate() + days);

  return date.getTime();
};

const renew = (since: number, plan: Plan): Subscription => {
  const date = new Date(since);

  do {
    date.setMonth(date.getMonth() + (plan === '$rc_annual' ? 12 : 1));
  } while (date.getTime() <= now());

  return {
    endsAt: date.getTime(),
    isActive: true,
    isTrial: false,
    packageId: plan,
    willRenew: true,
  };
};

const describe = ({
  endsAt,
  isTrial = false,
  plan,
  since,
  state,
}: Saved): Subscription => {
  switch (state) {
    case 'cancelled': {
      const end = endsAt ?? addDays(since, CANCELLED_DAYS);
      const isActive = now() <= end;

      return {
        endsAt: end,
        isActive,
        isTrial: isActive && isTrial,
        packageId: plan,
        willRenew: false,
      };
    }
    case 'expired': {
      return { ...none, endsAt: addDays(since, -1), packageId: plan };
    }
    // The trial ended yesterday, and the first payment failed.
    case 'grace':
    case 'hold': {
      const isActive = state === 'grace' && now() <= addDays(since, GRACE_DAYS);

      return {
        endsAt: addDays(since, -1),
        isActive,
        isTrial: isActive,
        packageId: plan,
        willRenew: false,
        ...(now() <= addDays(since, RETRY_DAYS) && { paymentFailed: true }),
      };
    }
    case 'plus': {
      return renew(since, plan);
    }
    case 'refunded': {
      return { ...none, endsAt: since, isRefunded: true, packageId: plan };
    }
    case 'trial': {
      const end = addDays(since, TRIAL_DAYS);

      return now() > end
        ? renew(end, plan)
        : {
            endsAt: end,
            isActive: true,
            isTrial: true,
            packageId: plan,
            willRenew: true,
          };
    }
    default: {
      return none;
    }
  }
};

/**
A made-up store. A year starts with the trial for someone who is `free`,
`failing` sells nothing, `pending` waits for a payment to be approved, `offline`
answers nothing, a card failed for `grace` and `hold`, and for `trialUsed`, restoring finds a plan bought on another
phone.
*/
export const standInStore = ({
  ask = () => Promise.resolve(true),
  load = () => undefined,
  save = () => undefined,
}: Options = {}): PurchasesProvider & { set: (state: StandIn) => void } => {
  const listeners = new Set<() => void>();
  const memory: { saved: Saved } = {
    saved: load() ?? { plan: '$rc_annual', since: now(), state: 'free' },
  };

  const change = (next: Partial<Saved> & Pick<Saved, 'state'>): void => {
    memory.saved = { plan: '$rc_annual', since: now(), ...next };
    save(memory.saved);

    for (const listener of listeners) {
      listener();
    }
  };

  const reach = async (task: 'ask' | 'sell'): Promise<void> => {
    // A real answer takes a moment too.
    await Promise.resolve();

    const { state } = memory.saved;

    if (state === 'offline') {
      throw new OfflineError();
    }

    if (state === 'failing' && task === 'sell') {
      throw new Error('The stand-in store failed');
    }
  };

  const hasTrial = (): boolean =>
    ['failing', 'free', 'pending'].includes(memory.saved.state);

  const getSubscription = async (): Promise<Subscription> => {
    await reach('ask');

    return describe(memory.saved);
  };

  return {
    getPackages: async () => {
      await reach('ask');

      return [hasTrial() ? { ...year, trialDays: TRIAL_DAYS } : year, month];
    },
    getSubscription,
    hasAccess: async () => {
      const { isActive } = await getSubscription();

      return isActive;
    },
    manage: async (page) => {
      if (page === 'payment') {
        if (await ask('Pay with another card?', 'Change it')) {
          change({ plan: memory.saved.plan, state: 'plus' });
        }

        return;
      }

      const { endsAt, isTrial, willRenew } = describe(memory.saved);

      if (!willRenew || !(await ask('Cancel Oddquest+?', 'Cancel it'))) {
        return;
      }

      const { plan, since } = memory.saved;

      change({ endsAt, isTrial, plan, since, state: 'cancelled' });
    },
    onChange: (listener) => {
      const own = (): void => {
        listener();
      };

      listeners.add(own);

      return () => {
        listeners.delete(own);
      };
    },
    purchase: async (packageId) => {
      await reach('sell');

      const item = [year, month].find(({ id }) => id === packageId);

      if (!item) {
        throw new Error(`Unknown package: ${packageId}`);
      }

      const isTrial = item === year && hasTrial();
      const terms = isTrial ? `${TRIAL_DAYS} days free, then ` : '';

      if (!(await ask(`${terms}${item.price} a ${item.period}`, 'Subscribe'))) {
        return 'cancelled';
      }

      if (memory.saved.state === 'pending') {
        return 'pending';
      }

      change({
        plan: item === year ? '$rc_annual' : '$rc_monthly',
        state: isTrial ? 'trial' : 'plus',
      });

      return 'purchased';
    },
    restore: async () => {
      await reach('sell');

      if (memory.saved.state === 'trialUsed') {
        change({ state: 'plus' });
      }
    },
    set: (state) => {
      change({ state });
    },
  };
};
