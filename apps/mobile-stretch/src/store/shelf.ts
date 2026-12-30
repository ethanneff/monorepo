import { isFinished } from '@/rules/entries';
import { attempt } from './attempt';
import { isTexts } from './checks';
import { openSaved } from './migrate';
import { pack, toSaved, unpack } from './pack';
import { getPhotoNames } from './photos';
import { type Disk, type OpenDisk } from './storage';
import { type StretchState } from './types';

export type Shelf = {
  /** Forgets what was put away for everyone. Throws when it can't. */
  clear: () => void;
  /** How many people have something put away. Throws when it can't be known. */
  count: () => number;
  /** How many finished days all of them have. Throws when it can't be known. */
  countDays: () => number;
  /** Forgets what was put away for someone. Throws when it can't. */
  drop: (owner: string) => void;
  /**
  The accounts of one person: this one, then those with the same address. Throws
  when the list can't be read.
  */
  find: (owner: string, email?: string) => string[];
  /** The names of every photo put away. Throws when one can't be known. */
  getPhotos: () => string[];
  /** Throws unless all of it is on the phone. */
  put: (owner: string, state: StretchState) => void;
  /** Reads what was put away for someone, and leaves it there. */
  read: (owner: string) => StretchState | undefined;
};

/** Whether both are known and the same. Case makes no difference in an address. */
export const isSameEmail = (one?: string, other?: string): boolean =>
  one !== undefined &&
  one.trim() !== '' &&
  one.trim().toLowerCase() === other?.trim().toLowerCase();

const OWNERS = 'owners';
const STATE = 'state';

/**
Holds what belongs to people who are not using the app now. Each has a file, so one
can be wiped without a risk for the others. A list says whose there are.
*/
export const createShelf = (
  openDisk: OpenDisk,
  name: string,
  makeState: () => StretchState,
): Shelf => {
  const list = openDisk(name);
  const files = new Map<string, Disk>();

  const open = (owner: string): Disk => {
    const file = files.get(owner) ?? openDisk(`${name}-${owner}`);

    files.set(owner, file);

    return file;
  };

  const getOwners = (): string[] => {
    const owners: unknown = JSON.parse(list.getString(OWNERS) ?? '[]');

    return isTexts(owners) ? (owners as string[]) : [];
  };

  const read = (owner: string): StretchState | undefined => {
    if (!getOwners().includes(owner)) {
      return undefined;
    }

    // They all shared the list's file at first.
    const save = unpack(
      open(owner).getString(STATE) ?? list.getString(owner) ?? '',
    );

    if (!save?.isWhole) {
      throw new Error('Oddquest could not read what it put away');
    }

    return openSaved(save, makeState()).state;
  };

  const drop = (owner: string): void => {
    const owners = getOwners();

    if (!owners.includes(owner)) {
      return;
    }

    open(owner).clearAll();

    if (owners.length === 1) {
      list.clearAll();
    } else {
      list.set(
        OWNERS,
        JSON.stringify(owners.filter((other) => other !== owner)),
      );
      list.set(owner, '');
    }
  };

  return {
    clear: () => {
      for (const owner of getOwners()) {
        drop(owner);
      }

      // Also when its list could not be read.
      list.clearAll();
    },
    count: () => getOwners().length,
    countDays: () =>
      getOwners()
        .flatMap((owner) => Object.values(read(owner)?.entries ?? {}))
        .filter((entry) => isFinished(entry)).length,
    drop,
    find: (owner, email) => {
      const owners = getOwners();

      return [
        ...owners.filter((other) => other === owner),
        ...owners.filter((other) => {
          const kept = attempt(() => read(other));

          return (
            other !== owner &&
            !kept.hasFailed &&
            isSameEmail(kept.value?.ownerEmail, email)
          );
        }),
      ];
    },
    getPhotos: () =>
      getOwners().flatMap((owner) => getPhotoNames(read(owner) ?? {})),
    put: (owner, state) => {
      const text = pack(toSaved(state), 0);

      open(owner).set(STATE, text);
      list.set(OWNERS, JSON.stringify([...new Set([...getOwners(), owner])]));

      const isKept =
        open(owner).getString(STATE) === text &&
        !attempt(() => read(owner)).hasFailed &&
        getOwners().includes(owner);

      if (!isKept) {
        throw new Error('Oddquest could not put its data away');
      }
    },
    read,
  };
};
