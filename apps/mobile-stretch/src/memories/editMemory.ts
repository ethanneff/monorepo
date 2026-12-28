import { isFinished } from '@/rules/entries';
import { attempt } from '@/store/attempt';
import { getNextTime } from '@/store/entries';
import { keepPhoto, removePhoto } from '@/store/photos';
import { report } from '@/store/reporter';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';

const findMemory = (id: string): Entry | undefined => {
  const { entries } = useStretch.getState();

  return Object.hasOwn(entries, id) && isFinished(entries[id])
    ? entries[id]
    : undefined;
};

const change = (
  { id, updatedAt }: Entry,
  changes: Pick<Entry, 'note'> | Pick<Entry, 'photo'>,
): void => {
  useStretch.setState((state) => {
    Object.assign(state.entries[id], {
      ...changes,
      updatedAt: getNextTime(updatedAt),
    });
  });
};

/** Words that are not saved yet, so closing the app loses none of them. */
export const saveDraft = (id: string, text: string): void => {
  if (findMemory(id)) {
    useStretch.setState((state) => {
      state.drafts[id] = text;
    });
  }
};

export const discardDraft = (id: string): void => {
  useStretch.setState((state) => {
    Reflect.deleteProperty(state.drafts, id);
  });
};

export const saveNote = (id: string, text: string): void => {
  const memory = findMemory(id);

  discardDraft(id);

  if (!memory) {
    return;
  }

  change(memory, { note: text.trim() === '' ? undefined : text });
  // Saves take turns between two files. The older one still has the old note.
  useStretch.setState({});
};

const deletePhoto = (name: string): void => {
  if (
    attempt(() => {
      removePhoto(name);
    }).hasFailed
  ) {
    report(new Error('Stretch could not delete a photo'));
  }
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

  change(memory, { photo: copy.value });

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

  change(memory, { photo: undefined });
  deletePhoto(memory.photo);
};

export const deleteMemory = (id: string): void => {
  discardDraft(id);
  useStretch.getState().actions.removeEntry(id);
};
