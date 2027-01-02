import { attempt } from '@shared/storage';
import { now } from '@shared/time';
import { type Entry } from '@/types';
import { findDraft, findEntry, getNextTime } from './entries';
import {
  createEntryTools,
  dropDraft,
  forgetPicked,
  type Input,
  isBlank,
  isMemory,
  joinNotes,
  touch,
} from './entryTools';
import { omit } from './omit';
import { keepPhoto } from './photos';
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
          return 'missing';
        }

        const {
          challengeId,
          day,
          journeyId,
          photo,
          source,
          status,
          updatedAt,
        } = entry;
        const draft = findDraft(get(), id);
        const isKept = change((state) => {
          state.entries[id] = {
            challengeId,
            day,
            deletedAt: now(),
            id,
            // So its journey still counts the day.
            ...(journeyId !== undefined && { journeyId }),
            source,
            status,
            updatedAt: getNextTime(updatedAt),
          };
          dropDraft(state, id);
        });

        // A restart would bring the memory back, so it is not called deleted.
        if (!isKept) {
          return 'notSaved';
        }

        saveTwice();
        forgetPhoto(photo);
        forgetPhoto(draft?.photo);

        return 'done';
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
        const words = draft?.joins ? joinNotes(entry.note, text) : text;
        const times = touch(entry);
        const next: Entry = {
          ...entry,
          ...times,
          longer: entry.longer ?? draft?.longer,
          note: isBlank(words) ? empty : words,
          noteAt: times.updatedAt,
          photo: entry.photo ?? draft?.photo,
        };
        const isKept = change((state) => {
          state.entries[id] = next;
          dropDraft(state, id);
        });

        if (!isKept) {
          setDraft(id, { ...draft, note: text });

          return 'notSaved';
        }

        saveTwice();

        if (draft?.photo !== next.photo) {
          forgetPhoto(draft?.photo);
        }

        return 'done';
      },
      setEasier: (id, easier) => {
        const entry = findEntry(get(), id);

        if (entry?.status !== 'active' && !isMemory(entry)) {
          return;
        }

        set((state) => {
          Object.assign(state.entries[id], { ...touch(entry), easier });
        });
      },
      setPhoto: (id, picked) => {
        const entry = findEntry(get(), id);

        if (!isMemory(entry)) {
          return 'missing';
        }

        const copy = attempt(() =>
          picked === undefined ? undefined : keepPhoto(picked),
        );

        if (copy.hasFailed) {
          input.report(new Error('Oddquest could not keep a photo'));

          return 'photoFailed';
        }

        const isKept = change((state) => {
          state.entries[id] = {
            ...omit(entry, 'photoElsewhere'),
            ...touch(entry),
            photo: copy.value,
          };
        });

        // The picker's copy stays, so the person can try again.
        if (!isKept) {
          forgetPhoto(copy.value);

          return 'notSaved';
        }

        forgetPicked(picked);
        forgetPhoto(entry.photo);

        return 'done';
      },
      setRating: (id, longer) => {
        const entry = findEntry(get(), id);

        if (!isMemory(entry)) {
          return 'missing';
        }

        const isKept = change((state) => {
          const times = touch(entry);

          Object.assign(state.entries[id], {
            ...times,
            longer,
            longerAt: times.updatedAt,
          });
        });

        return isKept ? 'done' : 'notSaved';
      },
    };
  };
