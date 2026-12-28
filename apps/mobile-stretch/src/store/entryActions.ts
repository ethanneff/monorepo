import { now } from '@/clock';
import { findDraft, findEntry, getNextTime } from './entries';
import {
  createEntryTools,
  dropDraft,
  type Input,
  isBlank,
  isMemory,
} from './entryTools';
import { type Creator, type EntryActions } from './types';

/** Changes to days that someone already has. */
export const createEntryActions =
  (input: Input): Creator<EntryActions> =>
  (set, get) => {
    const { change, forgetPhoto, saveTwice, setDraft } = createEntryTools(
      set,
      get,
      input,
    );

    return {
      removeEntry: (id) => {
        const entry = findEntry(get(), id);

        if (!isMemory(entry)) {
          return;
        }

        const { challengeId, day, photo, source, status, updatedAt } = entry;
        const draft = findDraft(get(), id);

        set((state) => {
          state.entries[id] = {
            challengeId,
            day,
            deletedAt: now(),
            id,
            source,
            status,
            updatedAt: getNextTime(updatedAt),
          };
          dropDraft(state, id);
        });
        saveTwice();

        // Until this is saved, a restart brings the memory back.
        if (!input.isSaved()) {
          return;
        }

        forgetPhoto(photo);
        forgetPhoto(draft?.photo);
      },
      saveNote: (id, text) => {
        const entry = findEntry(get(), id);

        if (!isMemory(entry)) {
          return 'missing';
        }

        const draft = findDraft(get(), id);
        // An emptied note is not the same as none: another phone's older one
        // must not come back.
        const empty = entry.note === undefined ? undefined : '';
        const isKept = change((state) => {
          Object.assign(state.entries[id], {
            note: isBlank(text) ? empty : text,
            updatedAt: getNextTime(entry.updatedAt),
          });
          dropDraft(state, id);
        });

        if (!isKept) {
          setDraft(id, { ...draft, note: text });

          return 'notSaved';
        }

        saveTwice();
        forgetPhoto(draft?.photo);

        return 'done';
      },
      setEasier: (id, easier) => {
        const entry = findEntry(get(), id);

        if (entry?.status !== 'active' && !isMemory(entry)) {
          return;
        }

        set((state) => {
          Object.assign(state.entries[id], {
            easier,
            updatedAt: getNextTime(entry.updatedAt),
          });
        });
      },
      setRating: (id, longer) => {
        const entry = findEntry(get(), id);

        if (!isMemory(entry)) {
          return 'missing';
        }

        const isKept = change((state) => {
          Object.assign(state.entries[id], {
            longer,
            updatedAt: getNextTime(entry.updatedAt),
          });
        });

        return isKept ? 'done' : 'notSaved';
      },
    };
  };
