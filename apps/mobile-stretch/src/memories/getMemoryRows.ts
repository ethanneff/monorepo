import { getWeekStart } from '@shared/time';
import { getFirstFreeDay } from '@/rules/limits';
import { type Entry } from '@/types';

export type MemoryRows = {
  /** Kept on the phone, but only shown with Oddquest+. */
  older: number;
  rows: Row[];
};

export type Row =
  { entry: Entry; type: 'memory' } | { type: 'week'; week: string };

/** Memories under the week they belong to. Takes and gives newest first. */
export const getMemoryRows = ({
  entries,
  isPlus,
  today,
}: {
  entries: Entry[];
  isPlus: boolean;
  today: string;
}): MemoryRows => {
  const first = getFirstFreeDay(today);
  const shown = isPlus ? entries : entries.filter(({ day }) => day >= first);
  const rows: Row[] = [];
  let last = '';

  for (const entry of shown) {
    const week = getWeekStart(entry.day);

    if (week !== last) {
      rows.push({ type: 'week', week });
      last = week;
    }

    rows.push({ entry, type: 'memory' });
  }

  return { older: entries.length - shown.length, rows };
};
