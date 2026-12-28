import { attempt } from './attempt';
import { isFields, isTexts } from './checks';
import { openSaved } from './migrate';
import { pack, toSaved, unpack } from './pack';
import { type Disk } from './storage';
import { type StretchState } from './types';

export type Shelf = {
  /** Forgets what was put away for someone. Throws when it can't. */
  drop: (owner: string) => void;
  /** The names of every photo put away. Throws when one can't be known. */
  getPhotos: () => string[];
  /** Throws unless all of it is on the phone. */
  put: (owner: string, state: StretchState) => void;
  /** Reads what was put away for someone, and leaves it there. */
  read: (owner: string) => StretchState | undefined;
};

const OWNERS = 'owners';

/** Holds what belongs to people who are not using the app now, each apart. */
export const createShelf = (
  disk: Disk,
  makeState: () => StretchState,
): Shelf => {
  const getOwners = (): string[] => {
    const owners: unknown = JSON.parse(disk.getString(OWNERS) ?? '[]');

    return isTexts(owners) ? (owners as string[]) : [];
  };

  const read = (owner: string): StretchState | undefined => {
    if (!getOwners().includes(owner)) {
      return undefined;
    }

    const save = unpack(disk.getString(owner) ?? '');

    if (!save?.isWhole) {
      throw new Error('Stretch could not read what it put away');
    }

    return openSaved(save, makeState()).state;
  };

  return {
    drop: (owner) => {
      const owners = getOwners();
      const others = owners.filter((other) => other !== owner);

      if (others.length === 0) {
        disk.clearAll();
      } else if (others.length < owners.length) {
        disk.set(OWNERS, JSON.stringify(others));
        disk.set(owner, '');
      }
    },
    getPhotos: () =>
      getOwners().flatMap((owner) => {
        const { entries = {}, hidden = {} } = read(owner) ?? {};

        return [...Object.values(entries), ...Object.values(hidden)].flatMap(
          (entry) =>
            isFields(entry) &&
            entry.deletedAt === undefined &&
            typeof entry.photo === 'string'
              ? entry.photo
              : [],
        );
      }),
    put: (owner, state) => {
      const text = pack(toSaved(state), 0);

      disk.set(owner, text);
      disk.set(OWNERS, JSON.stringify([...new Set([...getOwners(), owner])]));

      const isKept =
        disk.getString(owner) === text &&
        !attempt(() => read(owner)).hasFailed &&
        getOwners().includes(owner);

      if (!isKept) {
        throw new Error('Stretch could not put its data away');
      }
    },
    read,
  };
};
