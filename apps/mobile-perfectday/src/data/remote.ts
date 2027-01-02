import { AccountError, readAnswer } from '@shared/sync';
import { type State, tables } from '@/store/state';
import { supabase } from './client';
import { names, type Pulled, toRow } from './rows';

/** How many rows go up in one request. */
export const BATCH = 500;

const getClient = (): NonNullable<typeof supabase> => {
  if (!supabase) {
    throw new AccountError(503);
  }

  return supabase;
};

/** What changed in the account since the last push this phone has seen. */
export const fetchChanges = async (revision: number): Promise<Pulled> =>
  readAnswer(
    await getClient().rpc('perfectday_pull', { after_revision: revision }),
  ) as Pulled;

/**
The next rows to send. Parents come before children, because the database refuses
a step without its block.
*/
export const takeUnsent = ({ unsent }: State): State['unsent'] =>
  Object.fromEntries(
    tables
      .flatMap((table) =>
        Object.entries(unsent).filter(([key]) => key.startsWith(`${table}/`)),
      )
      .slice(0, BATCH),
  );

export const push = async (
  state: State,
  sent: State['unsent'],
): Promise<void> => {
  const keys = Object.keys(sent);
  const changes = Object.fromEntries(
    tables
      .map((table) => [
        names[table],
        keys
          .filter((key) => key.startsWith(`${table}/`))
          .map((key) => toRow(state, table, key.slice(table.length + 1))),
      ])
      .filter(([, rows]) => rows.length > 0),
  ) as Record<string, unknown[]>;

  readAnswer(await getClient().rpc('perfectday_push', { changes }));
};

/** Whether the account still holds this app's data. */
export const hasBackup = async (): Promise<boolean> =>
  readAnswer(
    await getClient().rpc('has_app_access', { app_id: 'perfectday' }),
  ) === true;
