import {
  attempt,
  createStorage,
  type OpenDisk,
  openDisk as openRealDisk,
  type Report,
  report as reportLater,
} from '@shared/storage';
import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { createActions } from './actions';
import { openSaved, VERSION } from './migrate';
import { clearCopies, getPhotoNames, sweepPhotos } from './photos';
import { createShelf } from './shelf';
import { toSaved } from './toSaved';
import { type SavedState, type StretchState, type StretchStore } from './types';

const NAME = 'stretch';

const makeState = (): StretchState => ({
  changedAt: {},
  choices: { comfort: 1, exclusions: [], interests: [] },
  drafts: {},
  entries: {},
  hidden: {},
  offers: { recapShown: false },
  onboarding: { step: 'welcome' },
  paces: [],
  seed: randomUUID(),
  settings: {},
  synced: { entries: {} },
  version: VERSION,
});

export const createStretch = ({
  openDisk,
  report,
}: {
  openDisk: OpenDisk;
  report: Report;
}) => {
  const storage = createStorage<SavedState>({
    appName: 'Oddquest',
    name: NAME,
    open: (save) => openSaved(save, makeState()),
    openDisk,
    report,
  });

  const shelf = createShelf(openDisk, `${NAME}-kept`, makeState);

  const store = create<StretchStore>()(
    persist(
      immer((...api) => ({
        ...makeState(),
        actions: createActions({
          clearDisk: () => {
            storage.removeItem(NAME);
          },
          isSaved: storage.isSaved,
          makeState,
          report,
          shelf,
        })(...api),
      })),
      {
        name: NAME,
        partialize: (state) => ({ ...toSaved(state), actions: undefined }),
        storage,
        version: 1,
      },
    ),
  );

  // When something could not be read, its photo may still be wanted.
  if (storage.isComplete()) {
    attempt(() => {
      sweepPhotos(
        new Set([...getPhotoNames(store.getState()), ...shelf.getPhotos()]),
      );
    });
  }

  attempt(() => {
    // The one being picked when Android closed the app is still wanted.
    clearCopies(store.getState().picking === undefined);
  });

  return store;
};

export type Oddquest = ReturnType<typeof createStretch>;

/** Everything the phone remembers about this person. */
export const useStretch: Oddquest = createStretch({
  openDisk: openRealDisk,
  report: reportLater,
});
