import { createIdentity } from './createServices.identity';
import {
  type AuthProvider,
  type EmailProvider,
  type Names,
  type PurchasesProvider,
  type PushProvider,
  type RemindersProvider,
  type Services,
  type ServicesConfig,
  type UpdatesProvider,
  type User,
} from './types';
import { withTimeout } from './withTimeout';

export class ServiceNotConfiguredError extends Error {
  public constructor(service: string) {
    super(`${service} is not configured`);
    this.name = 'ServiceNotConfiguredError';
  }
}

const toError = (value: unknown) => {
  if (value instanceof Error) return value;
  const hasMessage =
    typeof value === 'object' && value !== null && 'message' in value;
  return new Error(String(hasMessage ? value.message : value), {
    cause: value,
  });
};

const SIGN_OUT_WAIT = 5000;

const missing = (service: string) => () =>
  Promise.reject(new ServiceNotConfiguredError(service));

const noop = () => undefined;

const noAuth: AuthProvider = {
  deleteAccount: missing('auth'),
  onChange: () => noop,
  sendCode: missing('auth'),
  signOut: missing('auth'),
  verifyCode: missing('auth'),
};

const noEmail: EmailProvider = { send: missing('email') };

const noPurchases: PurchasesProvider = {
  getPackages: missing('purchases'),
  getSubscription: () =>
    Promise.resolve({ isActive: false, isTrial: false, willRenew: false }),
  hasAccess: () => Promise.resolve(false),
  manage: missing('purchases'),
  onChange: () => noop,
  purchase: missing('purchases'),
  restore: missing('purchases'),
};

const noPush: PushProvider = {
  register: missing('push'),
  unregister: () => Promise.resolve(),
};

const noReminders: RemindersProvider = {
  cancel: missing('reminders'),
  cancelAll: missing('reminders'),
  getPermission: () => Promise.resolve('denied'),
  onOpen: () => noop,
  plan: missing('reminders'),
  setDaily: missing('reminders'),
  setOnce: missing('reminders'),
};

const noUpdates: UpdatesProvider = {
  apply: () => Promise.resolve(),
  check: () => Promise.resolve('none'),
};

/**
Builds an app's services from the providers it picked. A failing provider is
reported to `errors` and never breaks the app or another provider. Anything
left out either does nothing or, when a person is waiting on the result,
rejects with `ServiceNotConfiguredError`.
*/
export const createServices = <N extends Names = Names>({
  analytics = [],
  auth = noAuth,
  email = noEmail,
  errors = [],
  purchases = noPurchases,
  push = noPush,
  reminders = noReminders,
  updates = noUpdates,
}: ServicesConfig): Services<N> => {
  const captureError: Services['errors']['capture'] = (value, context) => {
    const error = toError(value);
    for (const provider of errors) {
      try {
        provider.capture(error, context);
      } catch (providerError) {
        // eslint-disable-next-line no-console -- there is nowhere else to report it
        console.warn('An errors provider failed', providerError);
      }
    }
  };

  const run = async (action: () => Promise<void> | void) => {
    try {
      await action();
    } catch (error) {
      captureError(error);
    }
  };

  const runAll = <T>(
    providers: T[],
    action: (provider: T) => Promise<void> | void,
  ) => {
    for (const provider of providers) void run(() => action(provider));
  };

  const linked = [...errors, ...analytics, purchases, push];
  const identity = createIdentity(linked, run);
  const counter = analytics.find(({ getUserId }) => getUserId);
  let isStarted = false;

  const linkPurchases = async () => {
    if (!isStarted || !counter?.getUserId || !purchases.setAnalyticsId) return;
    try {
      await Promise.all([
        identity.settled(counter),
        identity.settled(purchases),
      ]);
    } catch {
      // Already reported. The wrong person must not be linked.
      return;
    }
    await purchases.setAnalyticsId((await counter.getUserId()) ?? null);
  };

  const changeUser = (user: null | User) => {
    identity.change(user);
    void run(linkPurchases);
  };

  return {
    analytics: {
      forget: () => {
        runAll(analytics, (provider) =>
          provider.forget ? provider.forget() : provider.setEnabled(false),
        );
        void run(linkPurchases);
      },
      screen: (name) => {
        runAll(analytics, (provider) => provider.screen(name));
      },
      setEnabled: (enabled) => {
        runAll(analytics, (provider) => provider.setEnabled(enabled));
        void run(linkPurchases);
      },
      track: (event, properties) => {
        runAll(analytics, (provider) => provider.track(event, properties));
      },
    },
    auth: {
      deleteAccount: async () => {
        // This also deletes the push tokens saved for this app.
        await auth.deleteAccount();
        changeUser(null);
      },
      onChange: auth.onChange,
      sendCode: auth.sendCode,
      signOut: async () => {
        // The person must still be signed in to remove their push token.
        await run(() =>
          withTimeout(push.unregister(), SIGN_OUT_WAIT, 'Turning off push'),
        );
        await auth.signOut();
        changeUser(null);
      },
      verifyCode: async (address, code) => {
        const user = await auth.verifyCode(address, code);
        // `onChange` reports this too, but only after the caller continues.
        changeUser(user);
        return user;
      },
    },
    email: { send: email.send },
    errors: {
      capture: captureError,
      testCrash: () => {
        runAll(errors, (provider) => provider.testCrash?.());
      },
    },
    purchases: {
      getPackages: async () => {
        await identity.settled(purchases);
        return purchases.getPackages();
      },
      getSubscription: async (entitlement, options) => {
        await identity.settled(purchases);
        return purchases.getSubscription(entitlement, options);
      },
      hasAccess: async (entitlement) => {
        await identity.settled(purchases);
        return purchases.hasAccess(entitlement);
      },
      manage: purchases.manage,
      onChange: purchases.onChange,
      purchase: async (packageId) => {
        await identity.settled(purchases);
        return purchases.purchase(packageId);
      },
      restore: async () => {
        await identity.settled(purchases);
        await purchases.restore();
      },
    },
    push: { register: push.register, unregister: push.unregister },
    reminders,
    start: () => {
      runAll([...linked, updates], (provider) => provider.start?.());
      isStarted = true;
      void run(linkPurchases);
      void run(async () => {
        const status = await updates.check();
        if (status === 'required') await updates.apply();
      });
      return auth.onChange(changeUser);
    },
    updates: { apply: updates.apply, check: updates.check },
  };
};
