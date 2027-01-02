import { createSync } from '@shared/sync';
import { services } from '@/services';
import { useDay } from '@/store/store';
import { fetchChanges, push, takeUnsent } from './remote';
import { fromPulled } from './rows';
import { getSyncOwner, useStatus } from './status';

type IsStill = () => boolean;

const pull = async (isStill: IsStill): Promise<void> => {
  const { actions, synced } = useDay.getState();
  const pulled = await fetchChanges(synced.revision);

  // Someone else can be here by now.
  if (!isStill()) {
    return;
  }

  actions.mergeRemote(fromPulled(pulled), {
    isLast: pulled.is_last,
    revision: pulled.revision,
  });

  // Another phone deleted the backup, and this one signed in again.
  if (synced.revision === 0 && pulled.revision === 0) {
    actions.sendAll();
  }

  if (!pulled.is_last) {
    await pull(isStill);
  }
};

const hasUnsent = (): boolean =>
  Object.keys(useDay.getState().unsent).length > 0;

const send = async (isStill: IsStill): Promise<void> => {
  const state = useDay.getState();
  const sent = takeUnsent(state);

  if (Object.keys(sent).length === 0) {
    return;
  }

  await push(state, sent);

  if (!isStill()) {
    return;
  }

  state.actions.markSent(sent);
  await send(isStill);
};

/** Syncs with the person's account. `useAccount` says how it went. */
export const syncNow = createSync({
  capture: (error) => {
    services.errors.capture(error);
  },
  getSyncOwner,
  hasUnsent,
  pull,
  send,
  useStatus,
  watch: ({ change }) => {
    useDay.subscribe((state, previous) => {
      if (state.unsent !== previous.unsent) {
        change();
      }
    });
  },
  watchUser: (listener) => {
    services.auth.onChange(listener);
  },
});
