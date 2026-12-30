import type * as Files from 'expo-file-system';
import { jest } from '@jest/globals';
import { type OneTimeReminder, type RemindersProvider } from '@shared/services';
import { type Saved } from './standInStore';
import { type StandIn } from './types';

export type Phone = {
  disk: Disk;
  files: typeof Files;
  /** The person says yes when the phone asks to allow notifications. */
  permission: 'granted' | 'unasked';
  /** What the phone will show, by ID. */
  reminders: Map<string, OneTimeReminder>;
  /** The saved files that this phone doesn't wipe when it is told to. */
  stuck: Set<string>;
};

type Disk = Map<string, Map<string, string>>;

const STORE = 'stretch-testing';
const SERVER = 'stretch-testing-backend';

const noop = (): void => undefined;

/** The memory of the store and the server, which no phone holds. */
const elsewhere: Disk = new Map();

const openFile = (disk: Disk, id: string): Map<string, string> => {
  const file = disk.get(id) ?? new Map<string, string>();

  disk.set(id, file);

  return file;
};

/** Stops all that runs, and makes the next `require` load everything again. */
export const unloadCode = (): void => {
  const time = Date.now();

  jest.resetModules();
  jest.clearAllTimers();
  // Both turn the fake clock back.
  jest.setSystemTime(time);
};

/** A phone where Oddquest was just installed. */
export const getPhone = (): Phone => {
  // Each phone has its own photos.
  unloadCode();

  return {
    disk: new Map(),
    files: jest.requireActual<typeof Files>(
      '@/store/__mocks__/expo-file-system',
    ),
    permission: 'unasked',
    reminders: new Map(),
    stuck: new Set(),
  };
};

/** The phone's saved files, for an app that can write until it is closed. */
export const makeMMKV =
  ({ disk, files: { File, Paths }, stuck }: Phone, isRunning: () => boolean) =>
  ({ id }: { id: string }) => {
    const isElsewhere = id === STORE || id === SERVER;
    const file = openFile(isElsewhere ? elsewhere : disk, id);
    const real = new File(Paths.document, 'mmkv', id);

    // As in a real one, what was saved stays readable until all is wiped.
    const append = (text: string): void => {
      if (!isElsewhere) {
        real.writeSync(`${real.exists ? real.textSync() : ''}${text}`);
      }
    };

    return {
      clearAll: () => {
        if (!isRunning() || stuck.has(id)) return;

        file.clear();

        if (real.exists) real.delete();
      },
      getString: (key: string) => file.get(key),
      remove: (key: string) => {
        if (isRunning()) file.delete(key);
      },
      set: (key: string, value: string) => {
        if (!isRunning()) return;

        file.set(key, value);
        append(value);
      },
    };
  };

/** The phone's own reminders. They stay when the app is closed. */
export const makeReminders = (
  phone: Phone,
  listen: (listener: (id: string) => void) => void,
): RemindersProvider => {
  const setOnce: RemindersProvider['setOnce'] = (reminder) => {
    if (reminder.at <= Date.now()) {
      return Promise.reject(new Error(`${reminder.id} is in the past`));
    }

    phone.permission = 'granted';
    phone.reminders.set(reminder.id, reminder);

    return Promise.resolve('granted');
  };

  return {
    cancel: (id) => {
      phone.reminders.delete(id);

      return Promise.resolve();
    },
    cancelAll: (prefix) => {
      for (const id of phone.reminders.keys()) {
        if (id.startsWith(prefix)) phone.reminders.delete(id);
      }

      return Promise.resolve();
    },
    getPermission: () => Promise.resolve(phone.permission),
    onOpen: (listener) => {
      listen(listener);

      return noop;
    },
    plan: async (prefix, reminders) => {
      for (const id of phone.reminders.keys()) {
        if (id.startsWith(prefix)) phone.reminders.delete(id);
      }

      await Promise.all(reminders.map((reminder) => setOnce(reminder)));

      return 'granted';
    },
    setDaily: () => Promise.reject(new Error('Oddquest plans each day apart')),
    setOnce,
  };
};

const getStore = (): Saved =>
  JSON.parse(
    openFile(elsewhere, STORE).get('store') ??
      JSON.stringify({ plan: '$rc_annual', since: Date.now(), state: 'free' }),
  ) as Saved;

export const isOnline = (): boolean => getStore().state !== 'offline';

/** Changes what the store says and nothing else. The app has to be closed. */
export const setStore = (state: StandIn): void => {
  openFile(elsewhere, STORE).set(
    'store',
    JSON.stringify({ ...getStore(), state }),
  );
};

/**
Deletes the app and all it kept. The store still knows about a plan, but tells
the new app only when someone restores it.
*/
export const deleteApp = (phone: Phone): void => {
  Object.assign(phone, getPhone());

  if (getStore().state !== 'free') setStore('trialUsed');
};

/** The names of the photos on the phone. */
export const getPhotos = ({ files: { Directory, Paths } }: Phone): string[] => {
  const folder = new Directory(Paths.document, 'photos');

  return folder.exists ? folder.list().map(({ name }) => name) : [];
};

/** All that is saved on the phone, as text to search in. */
export const getSaved = ({ disk }: Phone): string =>
  JSON.stringify([...disk].map(([id, file]) => [id, ...file]));

/** All that is saved on the server, as text to search in. */
export const getServer = (): string =>
  JSON.stringify([...openFile(elsewhere, SERVER)]);

/** Forgets the store and the server. */
export const clearElsewhere = (): void => {
  elsewhere.clear();
};
