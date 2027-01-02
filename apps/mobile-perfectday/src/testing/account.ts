import { type Database, openDatabase } from '@shared/services/testing/database';

/** Who the made-up server thinks is asking. */
export const server: {
  database?: Database;
  isOffline: boolean;
  /** Called after each request was carried out, such as to lose its answer. */
  requests: string[];
  who?: string;
} = { isOffline: false, requests: [] };

export const openServer = async (people: string[]): Promise<Database> => {
  const database = await openDatabase();

  await database.run('insert into auth.users select unnest($1::uuid[])', [
    people,
  ]);
  server.database = database;

  return database;
};

const sql: Record<string, [text: string, input: string]> = {
  has_app_access: ['select public.has_app_access($1) as data', 'app_id'],
  perfectday_pull: [
    'select public.perfectday_pull($1) as data',
    'after_revision',
  ],
  perfectday_push: ['select public.perfectday_push($1) as data', 'changes'],
};

/** Stands in for the database client, in front of a real Postgres. */
export const client = {
  rpc: async (name: string, input: Record<string, unknown>) => {
    const { database, isOffline, requests, who } = server;
    const [text, key] = sql[name];

    requests.push(name);

    if (isOffline || !database) {
      return { data: null, error: { code: '' }, status: 0 };
    }

    try {
      const [row] = await database.ask<{ data: unknown }>(who, text, [
        input[key],
      ]);

      return { data: row.data, error: null, status: 200 };
    } catch (error) {
      return {
        data: null,
        error: { code: (error as { code?: string }).code },
        status: 400,
      };
    }
  },
};
