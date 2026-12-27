import { type Linked, type User } from './types';

type Run = (action: () => Promise<void> | void) => Promise<void>;

/**
Tells each provider who is signed in, one change at a time. `run` must not
reject, so one failed provider never blocks a later change.
*/
export const createIdentity = (providers: Linked[], run: Run) => {
  let currentId: null | string = null;
  let pending = Promise.resolve();

  const enqueue = (action: (provider: Linked) => Promise<void> | void) => {
    const previous = pending;
    const next = async () => {
      await previous;
      await Promise.all(
        providers.map((provider) => run(() => action(provider))),
      );
    };
    pending = next();
  };

  return {
    change: (user: null | User) => {
      const nextId = user?.id ?? null;
      if (nextId === currentId) return;
      // A signed-out launch keeps the anonymous ID, so only reset a known user.
      if (currentId !== null) enqueue((provider) => provider.reset?.());
      if (user) enqueue((provider) => provider.identify?.(user));
      currentId = nextId;
    },
    settled: () => pending,
  };
};
