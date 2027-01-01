import { type Entry } from '@/types';
import { addToMemory, isBlank } from './entryTools';
import { type Draft } from './types';

/**
What becomes of words, a photo, or an answer that waits here when the account's
copy of the day arrives.
*/
export const meetDraft = (
  draft: Draft,
  old: Entry | undefined,
  entry: Entry | undefined,
): { draft?: Draft; entry?: Entry } => {
  // About a day that was only let go elsewhere, it can still be saved here.
  if (entry?.status !== 'done') {
    return { draft, entry };
  }

  // What was about a memory that was deleted elsewhere goes with it.
  if (entry.deletedAt !== undefined) {
    return { entry };
  }

  const { longer, note, photo, ...rest } = draft;
  const hasWords = !isBlank(note);
  const words: Draft | undefined = hasWords
    ? { ...rest, note, ...(entry.note !== old?.note && { joins: true }) }
    : undefined;

  if (old?.status === 'done') {
    return { draft: { ...draft, ...words }, entry };
  }

  // Another phone finished a day that was begun here. A photo and an answer have
  // a place in it at once. Words wait until the person sees both notes.
  return {
    draft: words,
    entry:
      longer === undefined && photo === undefined
        ? entry
        : addToMemory(entry, {
            longer: entry.longer ?? longer,
            photo: entry.photo ?? photo,
          }),
  };
};
