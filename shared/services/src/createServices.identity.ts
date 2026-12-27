import { type Linked, type User } from './types';

type Run = (action: () => Promise<void> | void) => Promise<void>;

/**
Tells each provider who is signed in. Each has its own queue, so changes
arrive in order and a stalled provider never holds up another. `run` must
not reject, so a failed change never blocks a later one.
*/
export const createIdentity = (providers: Linked[], run: Run) => {
  const queues = new Map(
    providers.map((provider) => [provider, Promise.resolve()]),
  );
  // Unknown until the first report. A signed-out launch still resets, in case
  // the last session expired. Providers ignore it when nobody was signed in.
  let current: 'unknown' | null | User = 'unknown';

  const enqueue = (action: (provider: Linked) => Promise<void> | void) => {
    for (const [provider, previous] of queues) {
      const next = async () => {
        await previous;
        await run(() => action(provider));
      };
      queues.set(provider, next());
    }
  };

  return {
    change: (user: null | User) => {
      const last = current === 'unknown' ? undefined : current;
      if (last === user || (last && last.id === user?.id)) return;
      if (last || !user) enqueue((provider) => provider.reset?.());
      if (user) enqueue((provider) => provider.identify?.(user));
      current = user;
    },
    settled: (provider: Linked) => queues.get(provider),
  };
};
