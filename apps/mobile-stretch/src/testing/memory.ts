import { now, setClockOffset } from '@shared/time';
import { createMMKV } from 'react-native-mmkv';
import { type Saved } from './standInStore';

// Kept apart from what the app remembers, and through a restart.
const disk = createMMKV({ id: 'stretch-testing' });

const CLOCK = 'clock';
const STORE = 'store';

const setOffset = (offset: number): void => {
  disk.set(CLOCK, String(offset));
  setClockOffset(offset);
};

export const resetClock = (): void => {
  setOffset(0);
};

export const moveClock = (by: { days: number; hours: number }): void => {
  const date = new Date(now());

  date.setDate(date.getDate() + by.days);
  setOffset(date.getTime() + by.hours * 3_600_000 - Date.now());
};

export const getSavedStore = (): Saved | undefined => {
  const text = disk.getString(STORE);

  return text ? (JSON.parse(text) as Saved) : undefined;
};

export const saveStore = (saved: Saved): void => {
  disk.set(STORE, JSON.stringify(saved));
};

export const forgetStore = (): void => {
  disk.remove(STORE);
};

setClockOffset(Number(disk.getString(CLOCK) ?? 0));
