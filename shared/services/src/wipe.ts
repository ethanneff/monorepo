import { type MMKV } from 'react-native-mmkv';

/** More than MMKV keeps of a file it clears, which is one page of memory. */
const BLANK = ' '.repeat(64 * 1024);

/**
Deletes all that a file holds. MMKV's `clearAll` only marks the file as empty, and
its old text can still be read there. This writes over it as well. The empty file
stays, because MMKV crashes when one is deleted while the app has it open.
*/
export const wipe = (file: Pick<MMKV, 'clearAll' | 'set'>): void => {
  file.clearAll();
  file.set('blank', BLANK);
  file.clearAll();
};
