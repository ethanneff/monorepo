import { now } from '@/clock';
import { attempt } from './attempt';
import { findDraft, findEntry } from './entries';
import { getProgress } from './journey';
import { keepPhoto, removePhoto } from './photos';
import { type Creator, type EntryActions, type Report } from './types';

export const createEntryActions =
  (report: Report): Creator<EntryActions> =>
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
        report(new Error('Stretch could not keep a photo'));

        return 'photoFailed';
      }

      const time = now();
      const text = note ?? findDraft(get(), id) ?? '';

      set((state) => {
        Object.assign(state.entries[id], {
          finishedAt: time,
          longer,
          note: text.trim() === '' ? undefined : text,
          photo: copy.value,
          status: 'done',
          updatedAt: time,
        });
        Reflect.deleteProperty(state.drafts, id);

        if (state.journey && getProgress(state, true).isFinished) {
          state.journey = undefined;
        }
      });

      return 'done';
    },
    removeEntry: (id) => {
      const entry = findEntry(get(), id);

      if (entry?.status !== 'done' || entry.deletedAt !== undefined) {
        return;
      }

      const { photo } = entry;
      const time = now();

      set((state) => {
        Object.assign(state.entries[id], {
          deletedAt: time,
          note: undefined,
          photo: undefined,
          updatedAt: time,
        });
      });

      if (
        photo &&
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
  });
