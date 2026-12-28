import { now } from '@/clock';
import { attempt } from './attempt';
import { findDraft, findEntry, getNextTime } from './entries';
import { getProgress } from './journey';
import { keepPhoto, removePhoto } from './photos';
import { type Creator, type EntryActions, type Report } from './types';

type Input = {
  /** Whether the last change is on the phone. */
  isSaved: () => boolean;
  report: Report;
};

export const createEntryActions =
  ({ isSaved, report }: Input): Creator<EntryActions> =>
  (set, get) => ({
    finish: (id, { longer, note, photo }) => {
      const entry = findEntry(get(), id);

      if (!entry || entry.status === 'swapped') {
        return 'missing';
      }

      if (entry.status === 'done') {
        return 'done';
      }

      const copy = attempt(() => (photo ? keepPhoto(photo) : undefined));

      if (copy.hasFailed) {
        if (note !== undefined) {
          set((state) => {
            state.drafts[id] = note;
          });
        }

        report(new Error('Stretch could not keep a photo'));

        return 'photoFailed';
      }

      const { drafts, journey, profileUpdatedAt } = get();
      const text = note ?? findDraft(get(), id) ?? '';

      set((state) => {
        Object.assign(state.entries[id], {
          finishedAt: now(),
          longer,
          note: text.trim() === '' ? undefined : text,
          photo: copy.value,
          status: 'done',
          updatedAt: getNextTime(entry.updatedAt),
        });
        Reflect.deleteProperty(state.drafts, id);

        if (!state.journey || !getProgress(state, true).isFinished) {
          return;
        }

        state.journey = undefined;
        state.profileUpdatedAt = getNextTime(state.profileUpdatedAt);
      });

      if (isSaved()) {
        return 'done';
      }

      const { value: name } = copy;

      set((state) => {
        state.drafts = note === undefined ? drafts : { ...drafts, [id]: note };
        state.entries[id] = entry;
        state.journey = journey;
        state.profileUpdatedAt = profileUpdatedAt;
      });

      if (name) {
        attempt(() => {
          removePhoto(name);
        });
      }

      return 'notSaved';
    },
    removeEntry: (id) => {
      const entry = findEntry(get(), id);

      if (entry?.status !== 'done' || entry.deletedAt !== undefined) {
        return;
      }

      const { photo } = entry;

      set((state) => {
        Object.assign(state.entries[id], {
          deletedAt: now(),
          note: undefined,
          photo: undefined,
          photoElsewhere: undefined,
          updatedAt: getNextTime(entry.updatedAt),
        });
      });
      // Saves take turns between two files. The older one still has the note.
      set({});

      // Until this is saved, a restart brings the memory back.
      if (
        photo &&
        isSaved() &&
        attempt(() => {
          removePhoto(photo);
        }).hasFailed
      ) {
        report(new Error('Stretch could not delete a photo'));
      }
    },
    saveDraft: (id, text) => {
      if (findEntry(get(), id)?.status !== 'active') {
        return;
      }

      set((state) => {
        state.drafts[id] = text;
      });
    },
    saveNote: (id, text) => {
      const entry = findEntry(get(), id);

      if (entry?.status !== 'done' || entry.deletedAt !== undefined) {
        return 'missing';
      }

      set((state) => {
        Object.assign(state.entries[id], {
          note: text.trim() === '' ? undefined : text,
          updatedAt: getNextTime(entry.updatedAt),
        });
        Reflect.deleteProperty(state.drafts, id);
      });

      if (!isSaved()) {
        set((state) => {
          state.drafts[id] = text;
          state.entries[id] = entry;
        });

        return 'notSaved';
      }

      // Saves take turns between two files. The older one still has the old note.
      set({});

      return 'done';
    },
  });
