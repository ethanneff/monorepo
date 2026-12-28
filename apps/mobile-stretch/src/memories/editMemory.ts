import { isFinished } from '@/rules/entries';
import { attempt } from '@/store/attempt';
import { getNextTime } from '@/store/entries';
import {
  clearShown,
  keepPhoto,
  removePhoto,
  removePicked,
} from '@/store/photos';
import { report } from '@/store/reporter';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';

const findMemory = (id: string): Entry | undefined => {
  const { entries } = useStretch.getState();

  return Object.hasOwn(entries, id) && isFinished(entries[id])
    ? entries[id]
    : undefined;
};

const setPhoto = ({ id, updatedAt }: Entry, photo?: string): void => {
  useStretch.setState((state) => {
    Object.assign(state.entries[id], {
      photo,
      updatedAt: getNextTime(updatedAt),
    });
  });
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

const deletePhoto = (name: string): void => {
  if (
    attempt(() => {
      removePhoto(name);
    }).hasFailed
  ) {
    report(new Error('Stretch could not delete a photo'));
  }

  void clearShown();
};

/** Copies a photo into the app and shows it with the memory. */
export const addPhoto = (id: string, uri: string): 'done' | 'failed' => {
  const memory = findMemory(id);

  if (!memory) {
    return 'failed';
  }

  const copy = attempt(() => keepPhoto(uri));

  if (copy.hasFailed) {
    report(new Error('Stretch could not keep a photo'));

    return 'failed';
  }

  setPhoto(memory, copy.value);
  attempt(() => {
    removePicked(uri);
  });

  if (memory.photo) {
    deletePhoto(memory.photo);
  }

  return 'done';
};

export const dropPhoto = (id: string): void => {
  const memory = findMemory(id);

  if (!memory?.photo) {
    return;
  }

  setPhoto(memory);
  deletePhoto(memory.photo);
};

export const deleteMemory = (id: string): void => {
  useStretch.getState().actions.removeEntry(id);
};
