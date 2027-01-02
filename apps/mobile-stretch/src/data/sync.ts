import { addEventListener } from '@react-native-community/netinfo';
import { now } from '@shared/time';
import { getAccess } from '@/access';
import { services } from '@/services';
import { selectUnsent } from '@/store/selectors';
import { getUnsentSettings } from '@/store/settings';
import { useStretch } from '@/store/store';
import { type Settings } from '@/store/types';
import { isTooOld, useUpdate } from '@/update/update';
import {
  AccountError,
  BATCH,
  fetchEntries,
  fetchSettings,
  push,
} from './remote';
import { getSyncOwner, useStatus } from './status';

/** Long enough to finish a swap or a few choices, and send them together. */
const PAUSE_MS = 2000;

const work: {
  isAskedAgain: boolean;
  isWatching: boolean;
  running?: Promise<void>;
  timer?: ReturnType<typeof setTimeout>;
} = { isAskedAgain: false, isWatching: false };

const isStill = (owner: string): boolean => getSyncOwner() === owner;

const pullPages = async (owner: string, settings?: Settings): Promise<void> => {
  const { actions, synced } = useStretch.getState();
  const { isLast, ...page } = await fetchEntries(synced.after);

  // Someone else can be here by now.
  if (!isStill(owner)) {
    return;
  }

  actions.mergeRemote({ ...page, settings });

  if (!isLast) {
    await pullPages(owner, settings);
  }
};

const pull = async (owner: string): Promise<void> => {
  const { actions, synced } = useStretch.getState();

  await pullPages(owner, await fetchSettings());

  // The account's challenge for today, or a pick made with its seed.
  if (
    synced.settings === undefined &&
    isStill(owner) &&
    useStretch.getState().onboarding.finishedAt !== undefined
  ) {
    actions.openToday(getAccess().isPlus);
  }
};

const hasUnsent = (): boolean => {
  const state = useStretch.getState();

  return (
    selectUnsent(state).length > 0 ||
    Object.keys(getUnsentSettings(state)).length > 0
  );
};

const send = async (owner: string): Promise<void> => {
  const state = useStretch.getState();
  const unsent = selectUnsent(state);
  const entries = unsent.slice(0, BATCH);
  const settings = getUnsentSettings(state);

  if (entries.length === 0 && Object.keys(settings).length === 0) {
    return;
  }

  await push(entries, settings);

  if (!isStill(owner)) {
    return;
  }

  state.actions.markSent({ entries, settings });

  if (unsent.length > BATCH) {
    await send(owner);
  }
};

const sync = async (): Promise<void> => {
  const owner = getSyncOwner();

  // The server may no longer understand what an old version sends.
  if (owner === undefined || isTooOld()) {
    return;
  }

  useStatus.setState({ isSyncing: true });

  try {
    await pull(owner);

    if (isStill(owner)) {
      await send(owner);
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
    services.errors.capture(error);
  }
};

const watch = (): void => {
  if (work.isWatching) {
    return;
  }

  work.isWatching = true;
  services.auth.onChange((user) => {
    useStatus.setState({ user });

    // For someone who signed in before the app kept the address.
    if (user?.email && user.id === useStretch.getState().owner) {
      useStretch.setState({ ownerEmail: user.email });
    }

    void syncLater();
  });

  let wasConnected: boolean | null = true;

  addEventListener(({ isConnected }) => {
    if (isConnected && !wasConnected) {
      void syncLater();
    }

    wasConnected = isConnected;
  });
  useUpdate.subscribe((_state, { update }) => {
    // The server took the lock back, and nothing was sent while it stood.
    if (update?.status === 'required' && !isTooOld()) {
      void syncLater();
    }
  });
  useStretch.subscribe((state, previous) => {
    if (
      state.entries === previous.entries &&
      state.changedAt === previous.changedAt &&
      state.synced === previous.synced
    ) {
      return;
    }

    clearTimeout(work.timer);

    if (getSyncOwner() === undefined || !hasUnsent()) {
      return;
    }

    work.timer = setTimeout(() => {
      void syncLater();
    }, PAUSE_MS);
  });
};

/**
Sends changes to the person's account and brings in newer ones. After the first
time it also follows sign-ins, changes, and the connection by itself. Being
offline is not an error: `useAccount` says so, and it tries again later.
*/
export const syncNow = (): Promise<void> => {
  watch();

  if (work.running) {
    work.isAskedAgain = true;
  } else {
    work.running = run();
  }

  return work.running;
};
