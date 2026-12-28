import { type StoreApi } from 'zustand';
import { type Entry } from '@/types';
import { attempt } from './attempt';
import { clearShown, removePhoto, removePicked } from './photos';
import {
  type Creator,
  type Draft,
  type Report,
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
    const { drafts, entries, journey, profileUpdatedAt } = get();

    set(make);

    if (isSaved()) {
      return true;
    }

    set({ drafts, entries, journey, profileUpdatedAt });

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
      report(new Error('Stretch could not delete a photo'));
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
