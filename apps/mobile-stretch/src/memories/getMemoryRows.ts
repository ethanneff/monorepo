import { addDays, getWeekStart } from '@/rules/days';
import { type Entry } from '@/types';

export type MemoryRows = {
  /** Kept on the phone, but only shown with Stretch+. */
  older: number;
  rows: Row[];
};

export type Row =
  { entry: Entry; type: 'memory' } | { type: 'week'; week: string };

const FREE_DAYS = 30;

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
  const first = addDays(today, 1 - FREE_DAYS);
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
