import {
  type AnalyticsProvider,
  type ErrorsProvider,
  type Linked,
  type ServicesConfig,
  type User,
} from '../types';

const noop = () => undefined;

/** Providers that record each call as `<name>.<method>:<first argument>`. */
export const fakeProviders = () => {
  const calls: string[] = [];
  const listeners = new Set<(user: null | User) => void>();

  const record = (name: string, argument?: boolean | string) => {
    calls.push(argument === undefined ? name : `${name}:${String(argument)}`);
  };

  const linked = (name: string): Required<Linked> => ({
    identify: (user) => {
      record(`${name}.identify`, user.id);
    },
    reset: () => {
      record(`${name}.reset`);
    },
    start: () => {
      record(`${name}.start`);
    },
  });

  const errors = (name: string): ErrorsProvider => ({
    ...linked(name),
    capture: (error) => {
      record(`${name}.capture`, error.message);
    },
    testCrash: () => {
      record(`${name}.testCrash`);
    },
  });

  const analytics = (name: string): AnalyticsProvider => ({
    ...linked(name),
    screen: (screen) => {
      record(`${name}.screen`, screen);
    },
    setEnabled: (enabled) => {
      record(`${name}.setEnabled`, enabled);
    },
    track: (event) => {
      record(`${name}.track`, event);
    },
  });

  const call = (name: string, argument?: boolean | string) => {
    record(name, argument);
    return Promise.resolve();
  };

  const answer = <T>(value: T, name: string, argument?: boolean | string) => {
    record(name, argument);
    return Promise.resolve(value);
  };

  const setUser = (user: null | User) => {
    for (const listener of listeners) listener(user);
  };

  // Supabase tells listeners after its own calls resolve.
  const emitLate = (user: null | User) => {
    setTimeout(() => {
      setUser(user);
    }, 0);
  };

  const config = {
    analytics: [analytics('analyticsA'), analytics('analyticsB')],
    auth: {
      deleteAccount: () => {
        emitLate(null);
        return call('auth.deleteAccount');
      },
      onChange: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      sendCode: (email) => call('auth.sendCode', email),
      signOut: () => {
        emitLate(null);
        return call('auth.signOut');
      },
      verifyCode: (email) => {
        emitLate({ email, id: '1' });
        return answer({ email, id: '1' }, 'auth.verifyCode', email);
      },
    },
    email: { send: (template) => call('email.send', template) },
    errors: [errors('errorsA'), errors('errorsB')],
    purchases: {
      ...linked('purchases'),
      getPackages: () =>
        answer(
          [
            {
              amount: 4.99,
              currency: 'USD',
              id: 'monthly',
              period: 'month',
              price: '$4.99',
              title: 'Monthly',
            },
          ],
          'purchases.getPackages',
        ),
      getSubscription: (name) =>
        answer(
          { isActive: true, isTrial: false, willRenew: true },
          'purchases.getSubscription',
          name,
        ),
      hasAccess: (name) => answer(true, 'purchases.hasAccess', name),
      manage: () => call('purchases.manage'),
      onChange: () => noop,
      purchase: (id) => answer('purchased', 'purchases.purchase', id),
      restore: () => call('purchases.restore'),
    },
    push: {
      ...linked('push'),
      register: () => answer('granted', 'push.register'),
      unregister: () => call('push.unregister'),
    },
    reminders: {
      cancel: (id) => call('reminders.cancel', id),
      cancelAll: (prefix) => call('reminders.cancelAll', prefix),
      getPermission: () => answer('granted', 'reminders.getPermission'),
      onOpen: () => noop,
      plan: (prefix) => answer('granted', 'reminders.plan', prefix),
      setDaily: ({ id }) => answer('granted', 'reminders.setDaily', id),
      setOnce: ({ id }) => answer('granted', 'reminders.setOnce', id),
    },
    updates: {
      ...linked('updates'),
      apply: () => call('updates.apply'),
      check: () =>
        answer<'none' | 'required' | 'staged'>('none', 'updates.check'),
    },
  } satisfies ServicesConfig;

  return { calls, config, setUser };
};
