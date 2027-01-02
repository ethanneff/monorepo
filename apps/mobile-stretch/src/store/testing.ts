import { type Disks, makeDisks } from '@shared/storage/testing';
import { Directory, Paths } from 'expo-file-system';
import { createStretch, type Oddquest } from './store';

type Phone = Omit<Disks, 'open' | 'report'> & {
  /** Opens the app again with whatever was saved. */
  open: () => Oddquest;
};

/** A made-up phone that keeps its saved text while the app restarts. */
export const makePhone = (saved: Record<string, string> = {}): Phone => {
  const { open, report, ...phone } = makeDisks(saved);

  return { ...phone, open: () => createStretch({ openDisk: open(), report }) };
};

/** Empties the made-up phone's photo folder. */
export const clearPhotos = (): void => {
  const root = new Directory('file:///phone');

  root.create({ idempotent: true });
  root.delete();
  Paths.document.create();
};

/** Local time, so a day is the same in every time zone the tests run in. */
export const at = (day: string, hour = 9): number =>
  new Date(`${day}T${String(hour).padStart(2, '0')}:00:00`).getTime();
