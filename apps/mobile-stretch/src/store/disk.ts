import { wipe } from '@shared/services';
import { File, Paths } from 'expo-file-system';
import { createMMKV } from 'react-native-mmkv';
import { type OpenDisk } from './storage';

/** What MMKV writes into a file that was wiped: a length, a name, and spaces. */
const HEADER = 64;
const SPACE = 32;

/** Whether nothing can be read in one of MMKV's files any more. */
export const isBlank = (id: string): boolean => {
  // MMKV keeps its files here on both systems.
  const file = new File(Paths.document, 'mmkv', id);

  return (
    !file.exists ||
    file.bytesSync().filter((byte) => byte !== 0 && byte !== SPACE).length <=
      HEADER
  );
};

/** Opens a file. Clearing it leaves nothing to read, or throws. */
export const openDisk: OpenDisk = (id) => {
  // A damaged file is thrown away by default. This keeps what can be read.
  const file = createMMKV({ id, recoveryStrategy: 'recover-on-error' });

  return {
    clearAll: () => {
      wipe(file);

      if (!isBlank(id)) {
        throw new Error('Oddquest could not wipe a file');
      }
    },
    getString: (key) => file.getString(key),
    set: (key, value) => {
      file.set(key, value);
    },
  };
};
