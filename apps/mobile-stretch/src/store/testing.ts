import { Directory, Paths } from 'expo-file-system';
import { type Disk, type OpenDisk } from './storage';
import { createStretch, type Oddquest } from './store';

type Phone = {
  /** What the phone refuses to do for now. */
  failing: Set<keyof Disk>;
  /** What is saved, by file and key, such as `stretch-1/state`. */
  files: Map<string, string>;
  /**
  Closes the app while it writes. As MMKV does, the file then holds a new start
  with an old end, or `nothing`. `share` is how much was written, and `skip` how
  many writes still go well before.
  */
  interrupt: (
    leaves: 'mixed' | 'nothing',
    options?: { share?: number; skip?: number },
  ) => void;
  /** Opens the app again with whatever was saved. */
  open: () => Oddquest;
  reports: Error[];
};

/** What errors from the phone say, to prove that no report repeats it. */
export const secret = 'marker-word';

/** A made-up phone that keeps its saved text while the app restarts. */
export const makePhone = (saved: Record<string, string> = {}): Phone => {
  const app: {
    interrupt?: (path: string, text: string) => void;
    run: number;
    skip: number;
  } = { run: 0, skip: 0 };
  const failing = new Set<keyof Disk>();
  const files = new Map(Object.entries(saved));
  const reports: Error[] = [];

  const check = (task: keyof Disk): void => {
    if (failing.has(task)) {
      throw new Error(secret);
    }
  };

  const makeOpenDisk =
    (run: number): OpenDisk =>
    (id) => ({
      clearAll: () => {
        check('clearAll');

        for (const path of files.keys()) {
          if (path.startsWith(`${id}/`)) {
            files.delete(path);
          }
        }
      },
      getString: (key) => {
        check('getString');

        return files.get(`${id}/${key}`);
      },
      set: (key, value) => {
        check('set');

        // An app that was closed writes nothing more.
        if (run !== app.run) {
          return;
        }

        const path = `${id}/${key}`;

        if (app.interrupt && app.skip === 0) {
          app.interrupt(path, value);
          app.interrupt = undefined;
          app.run += 1;
        } else {
          app.skip -= 1;
          files.set(path, value);
        }
      },
    });

  return {
    failing,
    files,
    interrupt: (leaves, { share = 0.5, skip = 0 } = {}) => {
      app.skip = skip;
      app.interrupt = (path, text) => {
        const cut = Math.floor(text.length * share);
        const end = (files.get(path) ?? '').slice(cut, text.length);

        if (leaves === 'nothing') {
          files.delete(path);
        } else {
          files.set(path, text.slice(0, cut) + end);
        }
      };
    },
    open: () =>
      createStretch({
        openDisk: makeOpenDisk(app.run),
        report: (error) => {
          reports.push(error);
        },
      }),
    reports,
  };
};

/** Empties the made-up phone's photo folder. */
export const clearPhotos = (): void => {
  const root = new Directory('file:///phone');

  root.create({ idempotent: true });
  root.delete();
  Paths.document.create();
};

/** Everything an error could carry into a report. */
export const getReported = (errors: Error[]): string =>
  errors
    .map(({ cause, message, stack }) => `${message} ${stack} ${cause}`)
    .join('\n');

/** Local time, so a day is the same in every time zone the tests run in. */
export const at = (day: string, hour = 9): number =>
  new Date(`${day}T${String(hour).padStart(2, '0')}:00:00`).getTime();
