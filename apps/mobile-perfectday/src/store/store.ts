import {
  createStorage,
  type OpenDisk,
  openDisk as openRealDisk,
  type Report,
  report as reportLater,
} from '@shared/storage';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { type Actions, createActions } from './actions';
import { openSaved, type SavedState, toSaved } from './saved';
import { makeState, type State } from './state';

const NAME = 'perfectday';

export type Store = State & { actions: Actions };

export const createDayStore = ({
  openDisk,
  report,
}: {
  openDisk: OpenDisk;
  report: Report;
}) => {
  const storage = createStorage<SavedState>({
    appName: 'Best Day Yet',
    name: NAME,
    open: (save) => {
      const { isDamaged, state } = openSaved(save);

      return { isDamaged, state: toSaved(state) };
    },
    openDisk,
    report,
  });

  const store = create<Store>()(
    persist(
      immer((set, get) => ({
        ...makeState(),
        actions: createActions(get, set),
      })),
      {
        merge: (saved, current) => ({
          ...current,
          ...(saved !== undefined &&
            openSaved({ state: saved as SavedState, version: 1 }).state),
        }),
        name: NAME,
        partialize: toSaved,
        storage,
        version: 1,
      },
    ),
  );

  return Object.assign(store, {
    /** Whether the last change is on the phone. It isn't when the phone is full. */
    isSaved: (): boolean => storage.isSaved(),
    /** Wipes the files, so nothing can be read in them, and starts empty. */
    wipe: (): void => {
      store.getState().actions.forget();
      storage.removeItem(NAME);
    },
  });
};

/** Everything the phone remembers about this person. */
export const useDay = createDayStore({
  openDisk: openRealDisk,
  report: reportLater,
});
