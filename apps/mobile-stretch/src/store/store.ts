import { randomUUID } from 'expo-crypto';
import { createMMKV } from 'react-native-mmkv';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { createActions } from './actions';
import { attempt } from './attempt';
import { type Fields, isFields } from './checks';
import { toSaved } from './pack';
import { sweepPhotos } from './photos';
import { report as reportLater } from './reporter';
import { createShelf } from './shelf';
import { createStorage, type OpenDisk } from './storage';
import { type Report, type StretchState, type StretchStore } from './types';

const NAME = 'stretch';

const makeState = (): StretchState => ({
  choices: { comfort: 1, exclusions: [], interests: [] },
  drafts: {},
  entries: {},
  hidden: {},
  offers: { lapseAsked: false, recapShown: false },
  onboarding: { step: 'welcome' },
  paces: [],
  profileUpdatedAt: 0,
  seed: randomUUID(),
  settings: { statistics: true },
  synced: { entries: {} },
  version: 1,
});

export const createStretch = ({
  openDisk,
  report,
}: {
  openDisk: OpenDisk;
  report: Report;
}) => {
  const storage = createStorage({ makeState, name: NAME, openDisk, report });

  const shelf = createShelf(openDisk(`${NAME}-kept`), makeState);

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
    const { entries, hidden } = store.getState();
    const kept = [...Object.values(entries), ...Object.values(hidden)]
      .filter((entry) => isFields(entry) && entry.deletedAt === undefined)
      .map((entry) => (entry as Fields).photo);

    attempt(() => {
      sweepPhotos(new Set([...kept, ...shelf.getPhotos()]));
    });
  }

  return store;
};

export type Stretch = ReturnType<typeof createStretch>;

/** Everything the phone remembers about this person. */
export const useStretch: Stretch = createStretch({
  // A damaged file is thrown away by default. This keeps what can be read.
  openDisk: (id) => createMMKV({ id, recoveryStrategy: 'recover-on-error' }),
  report: reportLater,
});
