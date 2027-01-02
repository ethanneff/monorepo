import { attempt, type Report } from '@shared/storage';
import { type StoreApi } from 'zustand';
import { type Entry } from '@/types';
import { getNextTime } from './entries';
import { clearShown, removePhoto, removePicked } from './photos';
import {
  type Creator,
  type Draft,
  type StretchState,
  type StretchStore,
} from './types';

export type Input = {
  /** Whether the last change is on the phone. */
  isSaved: () => boolean;
  report: Report;
};

type Set = Parameters<Creator<unknown>>[0];

export const isBlank = (text = ''): boolean => text.trim() === '';

export const isMemory = (entry: Entry | undefined): entry is Entry =>
  entry?.status === 'done' && entry.deletedAt === undefined;

/** Both notes of a day that two phones wrote about. One within the other is one. */
export const joinNotes = (saved = '', added = ''): string | undefined => {
  if (isBlank(added) || saved.includes(added.trim())) {
    return saved || undefined;
  }

  return isBlank(saved) || added.includes(saved.trim())
    ? added
    : `${saved}\n\n${added}`;
};

/** A later time for a day. What was said before keeps the time it was said. */
export const touch = ({
  longer,
  longerAt,
  note,
  noteAt,
  updatedAt,
}: Entry): Pick<Entry, 'longerAt' | 'noteAt' | 'updatedAt'> => ({
  ...(longer !== undefined && { longerAt: longerAt ?? updatedAt }),
  ...(note !== undefined && { noteAt: noteAt ?? updatedAt }),
  updatedAt: getNextTime(updatedAt),
});

/** Adds what was begun about a day here to the memory it became elsewhere. */
export const addToMemory = (
  entry: Entry,
  { longer = entry.longer, note, photo = entry.photo }: Draft,
): Entry => {
  const times = touch(entry);
  const { updatedAt } = times;
  const all = joinNotes(entry.note, note);

  return {
    ...entry,
    ...times,
    ...(longer !== entry.longer && { longer, longerAt: updatedAt }),
    ...(all !== entry.note && { note: all, noteAt: updatedAt }),
    photo,
  };
};

export const dropDraft = (state: StretchState, id: string): void => {
  Reflect.deleteProperty(state.drafts, id);
};

/** Deletes the picker's copy of a photo the app has kept now. */
export const forgetPicked = (uri: string | undefined): void => {
  if (uri !== undefined) {
    attempt(() => {
      removePicked(uri);
    });
  }
};

/** What the actions about entries do in the same way. */
export const createEntryTools = (
  set: Set,
  get: StoreApi<StretchStore>['getState'],
  { isSaved, report }: Input,
) => ({
  /** Makes a change, or none of it when the phone can't save it. */
  change: (make: (state: StretchState) => void): boolean => {
    const { changedAt, drafts, entries, journey } = get();

    set(make);

    if (isSaved()) {
      return true;
    }

    set({ changedAt, drafts, entries, journey });

    return false;
  },
  forgetPhoto: (name: string | undefined): void => {
    if (name === undefined) {
      return;
    }

    const { hasFailed } = attempt(() => {
      removePhoto(name);
    });

    if (hasFailed) {
      report(new Error('Oddquest could not delete a photo'));
    }

    void clearShown();
  },
  // Saves take turns between two files. The older one still has the old words.
  saveTwice: (): void => {
    set({});
  },
  setDraft: (id: string, draft: Draft): void => {
    set((state) => {
      state.drafts[id] = draft;
    });
  },
});
