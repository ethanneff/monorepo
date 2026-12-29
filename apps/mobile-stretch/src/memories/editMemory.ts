import { isFinished } from '@/rules/entries';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';

const findMemory = (id: string): Entry | undefined => {
  const { entries } = useStretch.getState();

  return Object.hasOwn(entries, id) && isFinished(entries[id])
    ? entries[id]
    : undefined;
};

/** Words that are not saved yet, so closing the app loses none of them. */
export const saveDraft = (id: string, text: string): void => {
  if (findMemory(id)) {
    useStretch.getState().actions.saveDraft(id, { note: text });
  }
};

export const discardDraft = (id: string): void => {
  useStretch.getState().actions.discardDraft(id);
};

/**
Copies a photo into the app and shows it with the memory. After `failed` nothing
changed, and the picked photo can be added again.
*/
export const addPhoto = (id: string, uri: string): 'done' | 'failed' =>
  useStretch.getState().actions.setPhoto(id, uri) === 'done'
    ? 'done'
    : 'failed';

/** Removes the photo of a memory. After `failed` it is still there. */
export const dropPhoto = (id: string): 'done' | 'failed' =>
  useStretch.getState().actions.setPhoto(id) === 'done' ? 'done' : 'failed';

/** Deletes a memory. After `failed` it is as it was. */
export const deleteMemory = (id: string): 'done' | 'failed' =>
  useStretch.getState().actions.removeEntry(id) === 'done' ? 'done' : 'failed';
