import { type Disk } from './storage';
import { createStretch, type Stretch } from './store';

type Phone = {
  /** What the phone refuses to do for now. */
  failing: Set<keyof Disk>;
  /** What is saved, by key. */
  files: Map<string, string>;
  /** Opens the app again with whatever was saved. */
  open: () => Stretch;
  reports: Error[];
};

/** What errors from the phone say, to prove that no report repeats it. */
export const secret = 'marker-word';

/** A made-up phone that keeps its saved text while the app restarts. */
export const makePhone = (saved: Record<string, string> = {}): Phone => {
  const failing = new Set<keyof Disk>();
  const files = new Map(Object.entries(saved));
  const reports: Error[] = [];

  const check = (task: keyof Disk): void => {
    if (failing.has(task)) {
      throw new Error(secret);
    }
  };

  const disk: Disk = {
    clearAll: () => {
      check('clearAll');
      files.clear();
    },
    getString: (key) => {
      check('getString');

      return files.get(key);
    },
    set: (key, value) => {
      check('set');
      files.set(key, value);
    },
  };

  return {
    failing,
    files,
    open: () =>
      createStretch({
        disk,
        report: (error) => {
          reports.push(error);
        },
      }),
    reports,
  };
};

/** Everything an error could carry into a report. */
export const getReported = (errors: Error[]): string =>
  errors
    .map(({ cause, message, stack }) => `${message} ${stack} ${cause}`)
    .join('\n');

/** Local time, so a day is the same in every time zone the tests run in. */
export const at = (day: string, hour = 9): number =>
  new Date(`${day}T${String(hour).padStart(2, '0')}:00:00`).getTime();
