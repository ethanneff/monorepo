/// <reference types="node" />
import { type PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const folder = path.join(__dirname, '../../supabase/migrations');

// What every Supabase project has before the first migration. As there, new
// tables and functions are open to all until a migration closes them.
const SUPABASE = `
  create role anon;
  create role authenticated;
  create role service_role bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public
    grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public
    grant all on functions to anon, authenticated, service_role;
  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
`;

/** Plain values, made by the test's own copy of JavaScript, with times as text. */
const copy = <Row>(rows: Row[]) =>
  // eslint-disable-next-line unicorn/prefer-structured-clone -- it keeps dates
  JSON.parse(JSON.stringify(rows)) as Row[];

/**
The apps' real database with all of its migrations, inside the test. It needs no
Docker and no network. A test file that uses it starts with
`@jest-environment @shared/services/testing/database-environment`.

To test what a migration does with data that is there, give its name: the
database then opens without it and later ones, until `migrate()`.
*/
export const openDatabase = async (before?: string) => {
  const { openEngine } = globalThis as {
    openEngine?: () => Promise<PGlite>;
  };
  if (!openEngine) throw new Error('This test needs the database environment');
  const database = await openEngine();
  await database.exec(SUPABASE);

  const files = readdirSync(folder).sort((a, b) => a.localeCompare(b));
  const split = before === undefined ? files.length : files.indexOf(before);
  if (split === -1) throw new Error(`There is no migration ${before}`);

  const apply = (names: string[]) =>
    database.exec(
      names
        .map((name) => readFileSync(path.join(folder, name), 'utf8'))
        .join('\n'),
    );
  await apply(files.slice(0, split));

  return {
    /** Runs one statement as a user, or as nobody, like the app's requests. */
    ask: async <Row = Record<string, unknown>>(
      who: string | undefined,
      sql: string,
      values: unknown[] = [],
    ): Promise<Row[]> =>
      database.transaction(async (transaction) => {
        await transaction.query(
          "select set_config('request.jwt.claim.sub', $1, true)",
          [who ?? ''],
        );
        await transaction.exec(
          `set local role ${who === undefined ? 'anon' : 'authenticated'}`,
        );
        const { rows } = await transaction.query<Row>(sql, values);
        return copy(rows);
      }),
    close: () => database.close(),
    /** Applies the migrations it was opened without. */
    migrate: () => apply(files.slice(split)),
    /** Runs one statement as the owner of the database. */
    run: async <Row = Record<string, unknown>>(
      sql: string,
      values: unknown[] = [],
    ): Promise<Row[]> => {
      const { rows } = await database.query<Row>(sql, values);
      return copy(rows);
    },
  };
};

export type Database = Awaited<ReturnType<typeof openDatabase>>;
