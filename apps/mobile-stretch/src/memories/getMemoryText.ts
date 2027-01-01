import { getEntryText } from '@/store/entries';
import { type Entry } from '@/types';

/** The challenge of a memory, in the version that was done. */
export const getMemoryText = (entry: Entry): string =>
  getEntryText(entry) ?? 'A challenge from another version of Oddquest';
