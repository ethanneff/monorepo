import { createSync } from '@shared/sync';
import { getAccess } from '@/access';
import { services } from '@/services';
import { selectUnsent } from '@/store/selectors';
import { getUnsentSettings } from '@/store/settings';
import { useStretch } from '@/store/store';
import { type Settings } from '@/store/types';
import { isTooOld, useUpdate } from '@/update/update';
import { BATCH, fetchEntries, fetchSettings, push } from './remote';
import { getSyncOwner, useStatus } from './status';

type IsStill = () => boolean;

const pullPages = async (
  isStill: IsStill,
  settings?: Settings,
): Promise<void> => {
  const { actions, synced } = useStretch.getState();
  const { isLast, ...page } = await fetchEntries(synced.after);

  // Someone else can be here by now.
  if (!isStill()) {
    return;
  }

  actions.mergeRemote({ ...page, settings });

  if (!isLast) {
    await pullPages(isStill, settings);
  }
};

const pull = async (isStill: IsStill): Promise<void> => {
  const { actions, synced } = useStretch.getState();

  await pullPages(isStill, await fetchSettings());

  // The account's challenge for today, or a pick made with its seed.
  if (
    synced.settings === undefined &&
    isStill() &&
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

const send = async (isStill: IsStill): Promise<void> => {
  const state = useStretch.getState();
  const unsent = selectUnsent(state);
  const entries = unsent.slice(0, BATCH);
  const settings = getUnsentSettings(state);

  if (entries.length === 0 && Object.keys(settings).length === 0) {
    return;
  }

  await push(entries, settings);

  if (!isStill()) {
    return;
  }

  state.actions.markSent({ entries, settings });

  if (unsent.length > BATCH) {
    await send(isStill);
  }
};

/** Syncs with the person's account. `useAccount` says how it went. */
export const syncNow = createSync({
  capture: (error) => {
    services.errors.capture(error);
  },
  getSyncOwner,
  hasUnsent,
  // The server may no longer understand what an old version sends.
  isPaused: isTooOld,
  pull,
  send,
  useStatus,
  watch: ({ change, retry }) => {
    useUpdate.subscribe((_state, { update }) => {
      // The server took the lock back, and nothing was sent while it stood.
      if (update?.status === 'required' && !isTooOld()) {
        retry();
      }
    });
    useStretch.subscribe((state, previous) => {
      if (
        state.entries !== previous.entries ||
        state.changedAt !== previous.changedAt ||
        state.synced !== previous.synced
      ) {
        change();
      }
    });
  },
  watchUser: (listener) => {
    services.auth.onChange((user) => {
      // For someone who signed in before the app kept the address.
      if (user?.email && user.id === useStretch.getState().owner) {
        useStretch.setState({ ownerEmail: user.email });
      }

      listener(user);
    });
  },
});
