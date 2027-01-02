import { attempt } from '@shared/storage';
import { canFinish, findDraft, findEntry } from './entries';
import {
  createEntryTools,
  dropDraft,
  forgetPicked,
  type Input,
  isMemory,
} from './entryTools';
import { findDraftNote } from './findDraftNote';
import { keepPhoto } from './photos';
import { type Creator, type Draft, type DraftActions } from './types';

/** Puts what was given over a draft. What is `undefined` is left out. */
const mergeDraft = (old: Draft | undefined, given: Draft): Draft =>
  Object.fromEntries(
    Object.entries<unknown>({ ...old, ...given }).filter(
      ([, value]) => value !== undefined,
    ),
  );

export const createDraftActions =
  (input: Input): Creator<DraftActions> =>
  (set, get) => {
    const { forgetPhoto, saveTwice, setDraft } = createEntryTools(
      set,
      get,
      input,
    );
    const { isSaved, report } = input;

    return {
      discardDraft: (id) => {
        const draft = findDraft(get(), id);

        if (!draft) {
          return;
        }

        set((state) => {
          dropDraft(state, id);
        });
        saveTwice();

        if (isSaved()) {
          forgetPhoto(draft.photo);
        }
      },
      openDraft: (id) => {
        const { joins, ...draft } = findDraft(get(), id) ?? {};

        if (joins) {
          setDraft(id, { ...draft, note: findDraftNote(get(), id) });
        }
      },
      saveDraft: (id, given) => {
        // One that another phone finished still takes what is written here.
        if (!canFinish(get(), id) && !isMemory(findEntry(get(), id))) {
          return 'missing';
        }

        const { photo: picked, ...answer } = given;
        const old = findDraft(get(), id);
        const copy = attempt(() =>
          picked === undefined ? undefined : keepPhoto(picked),
        );

        if (copy.hasFailed) {
          setDraft(id, mergeDraft(old, answer));
          report(new Error('Oddquest could not keep a photo'));

          return 'photoFailed';
        }

        const photo = 'photo' in given ? copy.value : old?.photo;

        setDraft(id, mergeDraft(old, { ...answer, photo }));

        if (!isSaved()) {
          // The words are still here to save again. The photo would be gone.
          if (copy.value !== undefined) {
            setDraft(id, mergeDraft(old, answer));
            forgetPhoto(copy.value);

            return 'photoFailed';
          }

          return 'done';
        }

        if (old?.photo !== photo) {
          forgetPhoto(old?.photo);
        }

        forgetPicked(picked);

        return 'done';
      },
    };
  };
