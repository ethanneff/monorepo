import { AccountError, readAnswer } from '@shared/sync';
import { type Settings, type Synced } from '@/store/types';
import { type Entry } from '@/types';
import { supabase } from './client';
import { type Row, toEntry, toRow } from './rows';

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

const getClient = (): NonNullable<typeof supabase> => {
  if (!supabase) {
    throw new AccountError(503);
  }

  return supabase;
};

/** What arrived in the account since the last look, by the server's clock. */
export const fetchEntries = async (
  after: Cursor | undefined,
): Promise<Changes> => {
  const rows = readAnswer(
    await getClient().rpc('stretch_pull', {
      after_id: after?.id ?? '',
      after_time: after?.time ?? '-infinity',
    }),
  ) as (Row & { saved_at: string })[];
  const last = rows.at(-1);

  return {
    after: last && { id: last.id, time: last.saved_at },
    entries: rows.map((row) => toEntry(row)),
    isLast: rows.length < PAGE,
  };
};

/** What the account keeps of the person's settings, if anything. */
export const fetchSettings = async (): Promise<Settings | undefined> => {
  const row = readAnswer(
    await getClient()
      .from('stretch_profiles')
      .select('profile')
      // Sync tries again by itself, and says at once when the phone is offline.
      .retry(false)
      .maybeSingle(),
  ) as null | { profile: Settings };

  return row?.profile;
};

/**
Whether the account still holds a backup. Leaving Oddquest deletes all of it at
once, together with the access that this asks about.
*/
export const hasBackup = async (): Promise<boolean> =>
  readAnswer(await getClient().rpc('has_app_access', { app_id: 'stretch' })) ===
  true;

export const push = async (
  entries: Entry[],
  settings: Settings = {},
): Promise<void> => {
  readAnswer(
    await getClient().rpc('stretch_push', {
      entries: entries.map((entry) => toRow(entry)),
      ...(Object.keys(settings).length > 0 && { profile: settings }),
    }),
  );
};
