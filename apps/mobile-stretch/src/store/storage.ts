import { type PersistStorage } from 'zustand/middleware';
import { attempt } from './attempt';
import { openSaved } from './migrate';
import { type Report, type StretchState } from './types';

/** The part of an MMKV file that the store uses. */
export type Disk = {
  clearAll: () => void;
  getString: (key: string) => string | undefined;
  set: (key: string, value: string) => void;
};

// Text that can't be fully read is copied to `<name>-damaged-1`, `-2`, and so
// on before anything is written over it.
export const createStorage = (
  disk: Disk,
  report: Report,
): PersistStorage<StretchState, void> => {
  const status: { isFailing: boolean; rescue?: () => void } = {
    isFailing: false,
  };

  const keepCopy = (name: string, text: string): void => {
    let copy = 1;

    while (disk.getString(`${name}-damaged-${copy}`) !== undefined) {
      copy += 1;
    }

    disk.set(`${name}-damaged-${copy}`, text);
  };

  return {
    getItem: (name) => {
      const read = attempt(() => disk.getString(name));

      status.rescue = undefined;

      if (read.hasFailed) {
        status.rescue = () => {
          const found = disk.getString(name);

          if (found !== undefined) {
            keepCopy(name, found);
          }
        };
        report(new Error('Stretch could not read its saved data'));

        return null;
      }

      const text = read.value;

      if (text === undefined) {
        return null;
      }

      const { isDamaged, state } = openSaved(text);

      if (isDamaged) {
        status.rescue = () => {
          keepCopy(name, text);
        };
        report(new Error('Some of the saved data in Stretch was damaged'));
      }

      // The store fills in whatever is missing.
      return state ? { state: state as StretchState, version: 1 } : null;
    },
    removeItem: () => {
      disk.clearAll();
      status.rescue = undefined;
    },
    setItem: (name, value) => {
      const { hasFailed } = attempt(() => {
        status.rescue?.();
        status.rescue = undefined;
        disk.set(name, JSON.stringify(value));
      });

      if (hasFailed && !status.isFailing) {
        report(new Error('Stretch could not save its data'));
      }

      status.isFailing = hasFailed;
    },
  };
};
