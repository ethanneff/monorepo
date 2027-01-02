import { type PersistStorage } from 'zustand/middleware';
import { attempt } from './attempt';
import { pack, type Save, unpack } from './pack';
import { type Report } from './reporter';

/** The part of an MMKV file that the store uses. */
export type Disk = {
  /** Deletes all of it, so nothing can be read in the file. Throws when it can't. */
  clearAll: () => void;
  getString: (key: string) => string | undefined;
  set: (key: string, value: string) => void;
};

/** Opens a file by its name. */
export type OpenDisk = (id: string) => Disk;

type Input<State> = {
  /** Names the app in reports. */
  appName: string;
  /** Names the files. It can't change once people have the app. */
  name: string;
  /**
  Turns what was saved into a state this version of the app can use. Damaged parts
  start at their defaults.
  */
  open: (save: Pick<Save, 'state' | 'version'>) => {
    isDamaged: boolean;
    state: State;
  };
  openDisk: OpenDisk;
  report: Report;
};

type Storage<State> = PersistStorage<State, void> & {
  /** Whether everything that was ever saved could be read. */
  isComplete: () => boolean;
  /** Whether the last change is on the phone. */
  isSaved: () => boolean;
};

const KEY = 'state';
const MOVED = 'moved';

const encoder = new TextEncoder();

/** How much of a file a text takes. Many letters take more than one byte. */
const getSize = (text: string): number => encoder.encode(text).length;

const compareBest = (a: Save, b: Save): number =>
  Number(b.isWhole) - Number(a.isWhole) || b.turn - a.turn;

// MMKV writes over a file's only key in place. If the app closes meanwhile, the
// file comes back empty, or with a new start and an old end. So saves take
// turns between two files, and the newest whole one is opened.
//
// The main file held the first format. Now it says when both files should have
// data, and keeps text that can't be fully read as `<name>-damaged-1`, `-2`,
// and so on.
export const createStorage = <State extends { version: number }>({
  appName,
  name,
  open,
  openDisk,
  report,
}: Input<State>): Storage<State> => {
  type Side = 0 | 1;
  const unread = `${appName} could not read its saved data`;
  const lost = `A save in ${appName} was cut short or lost`;
  const damaged = `Some of the saved data in ${appName} was damaged`;
  const main = openDisk(name);
  const files = [openDisk(`${name}-1`), openDisk(`${name}-2`)] as const;
  const status = {
    isComplete: false,
    isMoved: false,
    isSaved: true,
    next: 0 as Side,
    rescues: [] as (() => void)[],
    turn: 0,
  };

  const readMain = (): string | undefined => main.getString(name);

  const getCopyName = (copy: number): string => `${name}-damaged-${copy}`;

  const keepLater = (read: () => string | undefined): void => {
    status.rescues.push(() => {
      const text = read();

      if (text === undefined || text === MOVED) {
        return;
      }

      let copy = 1;

      while (main.getString(getCopyName(copy)) !== undefined) {
        copy += 1;
      }

      main.set(getCopyName(copy), text);
    });
  };

  const search = () => {
    const found: (Save & { next: Side; text: string })[] = [];
    const problems = new Set<string>();

    const look = (
      read: () => string | undefined,
      next: Side,
      problem: string,
    ): void => {
      const result = attempt(read);

      if (result.hasFailed) {
        problems.add(unread);
        keepLater(read);

        return;
      }

      const text = result.value;

      if (text === undefined) {
        if (status.isMoved) {
          problems.add(problem);
        }

        return;
      }

      const save = unpack(text);

      if (save) {
        found.push({ ...save, next, text });
      }

      if (save?.isWhole) {
        return;
      }

      problems.add(problem);
      keepLater(() => text);
    };

    look(() => files[0].getString(KEY), 1, lost);
    look(() => files[1].getString(KEY), 0, lost);

    if (!status.isMoved && found.every(({ isWhole }) => !isWhole)) {
      look(readMain, 0, damaged);
    }

    return { best: found.sort(compareBest).at(0), problems };
  };

  /** How many bytes of text each file has held. Unknown until it is read. */
  const sizes: [number?, number?] = [];

  // A shorter save leaves the end of the longer one before it in the file, where
  // words that someone deleted could still be read. Spaces take their place.
  const fill = (side: Side, text: string): string => {
    const old = sizes[side] ?? getSize(files[side].getString(KEY) ?? '');
    const size = getSize(text);

    sizes[side] = Math.max(old, size);

    return text + ' '.repeat(sizes[side] - size);
  };

  const write = (state: State): void => {
    const { next, turn } = status;

    files[next].set(KEY, fill(next, pack(state, turn + 1)));
    status.turn += 1;
    status.next = status.next === 0 ? 1 : 0;
  };

  return {
    getItem: () => {
      const marker = attempt(readMain);

      status.isMoved = !marker.hasFailed && marker.value === MOVED;
      status.rescues = [];

      const { best, problems } = search();
      // When all of it is lost, what was chosen is lost too.
      const save =
        best ?? (problems.size > 0 ? { state: {}, version: 1 } : undefined);
      const opened = save && open(save);

      if (best) {
        status.next = best.next;
        status.turn = best.turn;
      } else {
        // Whatever is in the files, the next save replaces both.
        status.isMoved = false;
      }

      if (opened?.isDamaged) {
        problems.add(damaged);

        if (best?.isWhole) {
          keepLater(() => best.text);
        }
      }

      for (const problem of problems) {
        report(new Error(problem));
      }

      const copy = attempt(() => main.getString(getCopyName(1)));

      status.isComplete =
        opened !== undefined &&
        problems.size === 0 &&
        !copy.hasFailed &&
        copy.value === undefined;

      return opened ? { state: opened.state, version: 1 } : null;
    },
    isComplete: () => status.isComplete,
    isSaved: () => status.isSaved,
    removeItem: () => {
      const results = [main, ...files].map((file) =>
        attempt(() => {
          file.clearAll();
        }),
      );

      sizes.length = 0;
      // The turns go on, so a file that was not cleared can't win.
      status.isMoved = false;
      status.rescues = [];

      if (results.some(({ hasFailed }) => hasFailed)) {
        throw new Error(`${appName} could not clear its files`);
      }
    },
    setItem: (_, { state }) => {
      const { hasFailed } = attempt(() => {
        while (status.rescues.length > 0) {
          status.rescues[0]();
          status.rescues.shift();
        }

        write(state);
      });

      if (hasFailed && status.isSaved) {
        report(new Error(`${appName} could not save its data`));
      }

      status.isSaved = !hasFailed;

      if (status.isSaved && !status.isMoved) {
        status.isMoved = !attempt(() => {
          write(state);
          main.set(name, MOVED);
        }).hasFailed;
      }
    },
  };
};
