import { type Entry } from '@/types';
import { type Fields, isFields } from './checks';
import { findEntry } from './entries';
import { isFromLater } from './migrate';
import { type Creator, type SyncActions } from './types';

const getTime = ({ updatedAt }: Fields): number =>
  typeof updatedAt === 'number' ? updatedAt : 0;

export const createSyncActions: Creator<SyncActions> = (set) => ({
  mergeRemote: ({ entries, profile }) => {
    set((state) => {
      for (const entry of entries) {
        const { id } = entry;
        const mine: unknown = findEntry(state, id) ?? state.hidden[id];
        const known = isFields(mine) ? mine : undefined;

        if (known && getTime(known) >= entry.updatedAt) {
          continue;
        }

        // A photo is only on the phone it was added on.
        const merged = { ...entry, photo: known?.photo };

        Reflect.deleteProperty(state.entries, id);
        Reflect.deleteProperty(state.hidden, id);

        if (isFromLater(merged)) {
          state.hidden[id] = merged;
        } else {
          state.entries[id] = merged as Entry;
        }
      }

      if (!profile || profile.updatedAt <= state.profileUpdatedAt) {
        return;
      }

      const { choices, paces, reminder, updatedAt } = profile;

      Object.assign(state, {
        choices,
        paces,
        profileUpdatedAt: updatedAt,
        reminder,
      });
    });
  },
  setOwner: (owner) => {
    set((state) => {
      state.owner = owner;
    });
  },
});
