import { type Profile, type Synced } from '@/store/types';
import { type Entry } from '@/types';
import { supabase } from './client';

/** How many entries go up in one request. */
export const BATCH = 200;
/** How many `stretch_pull` gives at once. */
const PAGE = 500;

type Changes = {
  after?: Cursor;
  entries: Entry[];
  isLast: boolean;
};

type Cursor = NonNullable<Synced['after']>;

type Result = {
  data: unknown;
  error: null | { code?: string };
  status: number;
};

type Row = {
  challenge_id: string;
  day: string;
  deleted_at: null | number;
  easier: boolean | null;
  finished_at: null | number;
  has_photo: boolean;
  id: string;
  journey_id: null | string;
  longer: Entry['longer'] | null;
  note: null | string;
  saved_at: string;
  source: Entry['source'];
  status: Entry['status'];
  updated_at: number;
};

/** Says only what kind of failure it was. The database's own words can quote a note. */
export class AccountError extends Error {
  public readonly isOffline: boolean;

  public constructor(status: number, code = '') {
    super(`The account did not answer: ${status} ${code}`.trim());
    this.name = 'AccountError';
    this.isOffline = status === 0;
  }
}

const getClient = (): NonNullable<typeof supabase> => {
  if (!supabase) {
    throw new AccountError(503);
  }

  return supabase;
};

const open = ({ data, error, status }: Result): unknown => {
  if (error) {
    throw new AccountError(status, error.code);
  }

  return data;
};

const toRow = (entry: Entry): Omit<Row, 'saved_at'> => ({
  challenge_id: entry.challengeId,
  day: entry.day,
  deleted_at: entry.deletedAt ?? null,
  easier: entry.easier ?? null,
  finished_at: entry.finishedAt ?? null,
  has_photo: Boolean(entry.photo) || entry.photoElsewhere === true,
  id: entry.id,
  journey_id: entry.journeyId ?? null,
  longer: entry.longer ?? null,
  note: entry.note ?? null,
  source: entry.source,
  status: entry.status,
  updated_at: entry.updatedAt,
});

/** The database says nothing with `null`, and the phone by leaving it out. */
const toEntry = (row: Row): Entry => ({
  challengeId: row.challenge_id,
  day: row.day,
  ...(row.deleted_at !== null && { deletedAt: row.deleted_at }),
  ...(row.easier !== null && { easier: row.easier }),
  ...(row.finished_at !== null && { finishedAt: row.finished_at }),
  id: row.id,
  ...(row.journey_id !== null && { journeyId: row.journey_id }),
  ...(row.longer !== null && { longer: row.longer }),
  ...(row.note !== null && { note: row.note }),
  ...(row.has_photo && { photoElsewhere: true }),
  source: row.source,
  status: row.status,
  updatedAt: row.updated_at,
});

/** What arrived in the account since the last look, by the server's clock. */
export const fetchEntries = async (
  after: Cursor | undefined,
): Promise<Changes> => {
  const rows = open(
    await getClient().rpc('stretch_pull', {
      after_id: after?.id ?? '',
      after_time: after?.time ?? '-infinity',
    }),
  ) as Row[];
  const last = rows.at(-1);

  return {
    after: last && { id: last.id, time: last.saved_at },
    entries: rows.map((row) => toEntry(row)),
    isLast: rows.length < PAGE,
  };
};

export const fetchProfile = async (): Promise<Profile | undefined> => {
  const row = open(
    await getClient()
      .from('stretch_profiles')
      .select('profile, updated_at')
      // Sync tries again by itself, and says at once when the phone is offline.
      .retry(false)
      .maybeSingle(),
  ) as null | { profile: Omit<Profile, 'updatedAt'>; updated_at: number };

  return row ? { ...row.profile, updatedAt: row.updated_at } : undefined;
};

/**
Whether the account still holds a backup. Leaving Stretch deletes all of it at
once, together with the access that this asks about.
*/
export const hasBackup = async (): Promise<boolean> =>
  open(await getClient().rpc('has_app_access', { app_id: 'stretch' })) === true;

export const push = async (
  entries: Entry[],
  profile?: Profile,
): Promise<void> => {
  open(
    await getClient().rpc('stretch_push', {
      entries: entries.map((entry) => toRow(entry)),
      ...(profile && { profile }),
    }),
  );
};
