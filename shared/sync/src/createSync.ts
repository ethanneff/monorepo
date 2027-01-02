import { addEventListener } from '@react-native-community/netinfo';
import { type User } from '@shared/services';
import { now } from '@shared/time';
import { AccountError } from './accountError';
import { type UseStatus } from './status';

/** Long enough to finish a few choices, and send them together. */
const PAUSE_MS = 2000;

type Input = {
  /** Reports an error of a sync that nobody waits for. */
  capture: (error: unknown) => void;
  /** The account to sync with, if any. */
  getSyncOwner: () => string | undefined;
  /** Whether the phone has changes that the account lacks. */
  hasUnsent: () => boolean;
  /** Whether nothing may be sent now, such as from a version that is too old. */
  isPaused?: () => boolean;
  /**
  Brings in what is new in the account. `isStill` says whether the same person is
  there, so ask it after every wait, before writing.
  */
  pull: (isStill: () => boolean) => Promise<void>;
  /** Sends all changes to the account. Ask `isStill` as in `pull`. */
  send: (isStill: () => boolean) => Promise<void>;
  useStatus: UseStatus;
  /** Starts listening, once, at the first sync. */
  watch: (on: {
    /** Call it when something changed on the phone. It is sent after a pause. */
    change: () => void;
    /** Call it when a sync could work again, to try at once. */
    retry: () => void;
  }) => void;
  watchUser: (listener: (user: null | User) => void) => void;
};

/**
Makes `syncNow`, which sends changes to the person's account and brings in newer
ones. After the first time it also follows sign-ins, changes, and the connection by
itself. Being offline is not an error: the status says so, and it tries again later.
*/
export const createSync = ({
  capture,
  getSyncOwner,
  hasUnsent,
  isPaused = () => false,
  pull,
  send,
  useStatus,
  watch,
  watchUser,
}: Input): (() => Promise<void>) => {
  const work: {
    isAskedAgain: boolean;
    isWatching: boolean;
    running?: Promise<void>;
    timer?: ReturnType<typeof setTimeout>;
  } = { isAskedAgain: false, isWatching: false };

  const sync = async (): Promise<void> => {
    const owner = getSyncOwner();
    const isStill = (): boolean => getSyncOwner() === owner;

    if (owner === undefined || isPaused()) {
      return;
    }

    useStatus.setState({ isSyncing: true });

    try {
      await pull(isStill);

      if (isStill()) {
        await send(isStill);
      }

      useStatus.setState({ problem: undefined, syncedAt: now() });
    } catch (error) {
      const isOffline = error instanceof AccountError && error.isOffline;

      useStatus.setState({ problem: isOffline ? 'offline' : 'failed' });

      if (!isOffline) {
        throw error;
      }
    } finally {
      useStatus.setState({ isSyncing: false });
    }
  };

  const repeat = async (): Promise<void> => {
    work.isAskedAgain = false;
    await sync();

    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- it can be asked while it waits
    if (work.isAskedAgain) {
      await repeat();
    }
  };

  const run = async (): Promise<void> => {
    try {
      await repeat();
    } finally {
      work.running = undefined;
    }
  };

  const syncLater = async (): Promise<void> => {
    try {
      await syncNow();
    } catch (error) {
      capture(error);
    }
  };

  const retry = (): void => {
    void syncLater();
  };

  const change = (): void => {
    clearTimeout(work.timer);

    if (getSyncOwner() !== undefined && hasUnsent()) {
      work.timer = setTimeout(retry, PAUSE_MS);
    }
  };

  const startWatching = (): void => {
    if (work.isWatching) {
      return;
    }

    work.isWatching = true;
    watchUser((user) => {
      useStatus.setState({ user });
      retry();
    });

    let wasConnected: boolean | null = true;

    addEventListener(({ isConnected }) => {
      if (isConnected && !wasConnected) {
        retry();
      }

      wasConnected = isConnected;
    });
    watch({ change, retry });
  };

  const syncNow = (): Promise<void> => {
    startWatching();

    if (work.running) {
      work.isAskedAgain = true;
    } else {
      work.running = run();
    }

    return work.running;
  };

  return syncNow;
};
