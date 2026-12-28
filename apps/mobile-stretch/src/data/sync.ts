import { addEventListener } from '@react-native-community/netinfo';
import { getAccess } from '@/access';
import { now } from '@/clock';
import { services } from '@/services';
import { getProfile } from '@/store/profile';
import { selectUnsent } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { type Profile } from '@/store/types';
import {
  AccountError,
  BATCH,
  fetchEntries,
  fetchProfile,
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

const pullPages = async (owner: string, profile?: Profile): Promise<void> => {
  const { actions, synced } = useStretch.getState();
  const { isLast, ...page } = await fetchEntries(synced.after);

  // Someone else can be here by now.
  if (!isStill(owner)) {
    return;
  }

  actions.mergeRemote({ ...page, profile });

  if (!isLast) {
    await pullPages(owner, profile);
  }
};

const pull = async (owner: string): Promise<void> => {
  const { actions, synced } = useStretch.getState();

  await pullPages(owner, await fetchProfile());

  // The account's challenge for today, or a pick made with its seed.
  if (
    synced.profile === undefined &&
    isStill(owner) &&
    useStretch.getState().onboarding.finishedAt !== undefined
  ) {
    actions.openToday(getAccess().isPlus);
  }
};

const isProfileUnsent = (): boolean => {
  const { profileUpdatedAt, synced } = useStretch.getState();

  return synced.profile !== profileUpdatedAt;
};

const hasUnsent = (): boolean =>
  isProfileUnsent() || selectUnsent(useStretch.getState()).length > 0;

const send = async (owner: string): Promise<void> => {
  const state = useStretch.getState();
  const unsent = selectUnsent(state);
  const entries = unsent.slice(0, BATCH);
  const profile = isProfileUnsent() ? getProfile(state) : undefined;

  if (!profile && entries.length === 0) {
    return;
  }

  await push(entries, profile);

  if (!isStill(owner)) {
    return;
  }

  state.actions.markSent({ entries, profile });

  if (unsent.length > BATCH) {
    await send(owner);
  }
};

const sync = async (): Promise<void> => {
  const owner = getSyncOwner();

  if (owner === undefined) {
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
    process.stderr.write(`user ${String(user?.id)}\n`);
    useStatus.setState({ user });
    void syncLater();
  });

  let wasConnected: boolean | null = true;

  addEventListener(({ isConnected }) => {
    if (isConnected && !wasConnected) {
      void syncLater();
    }

    wasConnected = isConnected;
  });
  useStretch.subscribe((state, previous) => {
    if (
      state.entries === previous.entries &&
      state.profileUpdatedAt === previous.profileUpdatedAt &&
      state.synced === previous.synced
    ) {
      return;
    }

    clearTimeout(work.timer);
    process.stderr.write(
      `change owner=${String(getSyncOwner())} unsent=${String(hasUnsent())}\n`,
    );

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
