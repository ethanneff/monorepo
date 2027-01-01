import { type Entry } from '@/types';
import { getSaidAt, hasPhoto } from './entries';

/** A day as the database keeps it. */
export type Row = {
  challenge_id: string;
  cleared_at: null | number;
  day: string;
  deleted_at: null | number;
  easier: boolean | null;
  finished_at: null | number;
  has_photo: boolean;
  id: string;
  journey_id: null | string;
  longer: Entry['longer'] | null;
  longer_at: null | number;
  note: null | string;
  note_at: null | number;
  source: Entry['source'];
  status: Entry['status'];
  updated_at: number;
};

/**
A note as the database can keep it: without half an emoji, which some keyboards
leave behind, and without letters that have no code. One note that it refuses
would stop every backup.
*/
const clean = (note: string): string =>
  Array.from(note, (letter) => {
    const code = letter.codePointAt(0) ?? 0;

    return code === 0 || (code >= 0xd8_00 && code <= 0xdf_ff) ? '' : letter;
  }).join('');

export const toRow = (entry: Entry): Row => ({
  challenge_id: entry.challengeId,
  cleared_at: entry.clearedAt ?? null,
  day: entry.day,
  deleted_at: entry.deletedAt ?? null,
  easier: entry.easier ?? null,
  finished_at: entry.finishedAt ?? null,
  has_photo: hasPhoto(entry),
  id: entry.id,
  // The account keeps nothing but the day of a deleted memory.
  journey_id: entry.deletedAt === undefined ? (entry.journeyId ?? null) : null,
  longer: entry.longer ?? null,
  longer_at: entry.longer === undefined ? null : getSaidAt(entry, 'longer'),
  note: entry.note === undefined ? null : clean(entry.note),
  note_at: entry.note === undefined ? null : getSaidAt(entry, 'note'),
  source: entry.source,
  status: entry.status,
  updated_at: entry.updatedAt,
});

/** The database says nothing with `null`, and the phone by leaving it out. */
export const toEntry = (row: Row): Entry => ({
  challengeId: row.challenge_id,
  ...(row.cleared_at !== null && { clearedAt: row.cleared_at }),
  day: row.day,
  ...(row.deleted_at !== null && { deletedAt: row.deleted_at }),
  ...(row.easier !== null && { easier: row.easier }),
  ...(row.finished_at !== null && { finishedAt: row.finished_at }),
  id: row.id,
  ...(row.journey_id !== null && { journeyId: row.journey_id }),
  ...(row.longer !== null && { longer: row.longer }),
  ...(row.longer_at !== null &&
    row.longer_at !== row.updated_at && { longerAt: row.longer_at }),
  ...(row.note !== null && { note: row.note }),
  ...(row.note_at !== null &&
    row.note_at !== row.updated_at && { noteAt: row.note_at }),
  ...(row.has_photo && { photoElsewhere: true }),
  source: row.source,
  status: row.status,
  updatedAt: row.updated_at,
});

/** Whether the account would keep the same for both. */
export const isSameRow = (a: Entry, b: Entry): boolean => {
  const other = toRow(b);

  return Object.entries(toRow(a)).every(
    ([key, value]) => value === other[key as keyof Row],
  );
};
