import { type Linked, type User } from './types';

type Action = (provider: Linked) => Promise<void> | void;
type Run = (action: () => Promise<void>) => Promise<void>;

/**
Runs one provider's identity changes in order. A failed change never blocks a
later one, and is remembered until it is retried or a later change succeeds.
*/
const createQueue = (provider: Linked) => {
  let failed: Action | null = null;
  let last: Promise<unknown> = Promise.resolve();

  const attempt = async (action: Action) => {
    failed = action;
    await action(provider);
    failed = null;
  };

  const add = (task: () => Promise<void>) => {
    const previous = last;
    const next = async () => {
      await previous;
      await task();
    };
    const result = next();
    last = Promise.allSettled([result]);
    return result;
  };

  return {
    change: (action: Action) => add(() => attempt(action)),
    settled: () =>
      add(async () => {
        if (failed) await attempt(failed);
      }),
  };
};

/**
Tells each provider who is signed in. Each has its own queue, so a stalled
provider never holds up another. `run` reports failures and must not reject.
*/
export const createIdentity = (providers: Linked[], run: Run) => {
  const queues = new Map(
    providers.map((provider) => [provider, createQueue(provider)]),
  );
  // Unknown until the first report. A signed-out launch still resets, in case
  // the last session expired. Providers ignore it when nobody was signed in.
  let current: 'unknown' | null | User = 'unknown';

  const enqueue = (action: Action) => {
    for (const queue of queues.values()) void run(() => queue.change(action));
  };

  return {
    change: (user: null | User) => {
      const last = current === 'unknown' ? undefined : current;
      if (last === user || (last && last.id === user?.id)) return;
      if (last || !user) enqueue((provider) => provider.reset?.());
      if (user) enqueue((provider) => provider.identify?.(user));
      current = user;
    },
    /** Retries a failed change, and rejects if the provider is still on the wrong user. */
    settled: (provider: Linked) => queues.get(provider)?.settled(),
  };
};
