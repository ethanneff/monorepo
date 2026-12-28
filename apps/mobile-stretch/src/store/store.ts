import { randomUUID } from 'expo-crypto';
import { createMMKV } from 'react-native-mmkv';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { createActions } from './actions';
import { report as reportLater } from './reporter';
import { createStorage, type Disk } from './storage';
import { type Report, type StretchState, type StretchStore } from './types';

const NAME = 'stretch';

const makeState = (): StretchState => ({
  choices: { comfort: 1, exclusions: [], interests: [] },
  drafts: {},
  entries: {},
  offers: { lapseAsked: false, recapShown: false },
  onboarding: { step: 'welcome' },
  paces: [],
  profileUpdatedAt: 0,
  seed: randomUUID(),
  settings: { statistics: true },
  version: 1,
});

export const createStretch = ({
  disk,
  report,
}: {
  disk: Disk;
  report: Report;
}) => {
  const storage = createStorage(disk, report);

  return create<StretchStore>()(
    persist(
      immer((...api) => ({
        ...makeState(),
        actions: createActions({
          clearDisk: () => {
            storage.removeItem(NAME);
          },
          makeState,
          report,
        })(...api),
      })),
      {
        name: NAME,
        partialize: (state) => ({ ...state, actions: undefined }),
        storage,
        version: 1,
      },
    ),
  );
};

export type Stretch = ReturnType<typeof createStretch>;

/** Everything the phone remembers about this person. */
export const useStretch: Stretch = createStretch({
  // A damaged file is thrown away by default. This keeps what can be read.
  disk: createMMKV({ id: NAME, recoveryStrategy: 'recover-on-error' }),
  report: reportLater,
});
