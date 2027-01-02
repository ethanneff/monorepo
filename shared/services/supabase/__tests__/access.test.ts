/** @jest-environment @shared/services/testing/database-environment */
import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { type Database, openDatabase } from '../../src/testing/database';

const ann = '00000000-0000-4000-8000-00000000000a';
const bob = '00000000-0000-4000-8000-00000000000b';
/** Signed in to another app only. */
const guest = '00000000-0000-4000-8000-00000000000c';
/** Was a member once. */
const blocked = '00000000-0000-4000-8000-00000000000d';

const entry = {
  challenge_id: 'c1',
  day: '2026-12-28',
  has_photo: false,
  id: 'one',
  note: 'private words',
  source: 'daily',
  status: 'done',
  updated_at: 5,
};
const settings = {
  'interests.social': { at: 5, value: true },
  'paces.2026-12-28': { at: 5, value: 3 },
  seed: { at: 5, value: 'private seed' },
};
const PUSH = 'select public.stretch_push($1, $2)';

describe('who can reach what in the database', () => {
  let database: Database;

  beforeAll(async () => {
    database = await openDatabase();
    await database.run('insert into auth.users select unnest($1::uuid[])', [
      [ann, bob, guest, blocked],
    ]);

    for (const person of [ann, bob, blocked]) {
      await database.ask(person, "select public.join_app('stretch')");
      await database.ask(person, PUSH, [[entry], settings]);
      await database.ask(
        person,
        "select public.save_push_token($1, 'stretch')",
        [`token of ${person}`],
      );
    }

    await database.run(
      'update public.app_access set revoked_at = now() where user_id = $1',
      [blocked],
    );
  });

  afterAll(async () => {
    await database.close();
  });

  // A table that a later migration adds is checked here too, without anyone
  // having to think of it.
  it('guards every table, and shows people nothing but their own rows', async () => {
    const tables = await database.run<{ is_guarded: boolean; name: string }>(
      `select relname as name, relrowsecurity as is_guarded from pg_class
       where relnamespace = 'public'::regnamespace and relkind = 'r'`,
    );

    expect(tables.map(({ name }) => name)).toStrictEqual(
      expect.arrayContaining(['app_access', 'stretch_entries']),
    );
    expect(tables.filter((table) => !table.is_guarded)).toStrictEqual([]);

    for (const { name } of tables) {
      for (const asker of [undefined, ann, guest, blocked]) {
        const seen = await readAll(asker, name);

        expect({
          asker,
          name,
          others: seen.filter((row) => row.user_id !== ann),
        }).toStrictEqual({ asker, name, others: [] });
      }
    }
  });

  const readAll = async (asker: string | undefined, table: string) => {
    try {
      return await database.ask(asker, `select * from public.${table}`);
    } catch (error) {
      expect(String(error)).toContain('permission denied');

      return [];
    }
  };

  it('gives a member their own days and settings', async () => {
    await expect(
      database.ask(ann, 'select user_id, note from public.stretch_entries'),
    ).resolves.toStrictEqual([{ note: 'private words', user_id: ann }]);
    await expect(
      database.ask(ann, 'select public.stretch_pull_settings() as settings'),
    ).resolves.toStrictEqual([{ settings }]);
    await expect(
      database.ask(
        ann,
        "select user_id from public.stretch_pull('-infinity', '')",
      ),
    ).resolves.toStrictEqual([{ user_id: ann }]);
  });

  it.each([
    { asker: guest, who: 'someone who never joined' },
    { asker: blocked, who: 'someone who was blocked' },
  ])('shows nothing to $who', async ({ asker }) => {
    await expect(
      database.ask(asker, "select * from public.stretch_pull('-infinity', '')"),
    ).resolves.toStrictEqual([]);
    await expect(
      database.ask(asker, 'select public.stretch_pull_settings() as settings'),
    ).resolves.toStrictEqual([{ settings: null }]);
    await expect(
      database.ask(asker, PUSH, [[entry], settings]),
    ).rejects.toThrow('No access to this app');
  });

  it.each([
    "insert into public.stretch_entries (user_id, id, challenge_id, day, source, status, updated_at, saved_at) values (auth.uid(), 'x', 'c', '2026-12-28', 'daily', 'done', 1, now())",
    "update public.stretch_entries set note = 'forged'",
    'delete from public.stretch_entries',
    'update public.stretch_profiles set comfort = 1',
    'delete from public.stretch_profiles',
    'update public.stretch_choices set is_chosen = false',
    'delete from public.stretch_choices',
    'update public.stretch_paces set pace = 1',
    'delete from public.stretch_paces',
    "select public.stretch_save_settings(auth.uid(), '{}')",
    'select public.stretch_join(e, e) from public.stretch_entries as e',
    "select public.stretch_join_settings('{}', '{}')",
  ])('lets nobody go around the functions: %s', async (sql) => {
    for (const asker of [undefined, ann, blocked]) {
      await expect(database.ask(asker, sql)).rejects.toThrow(
        'permission denied',
      );
    }
  });

  it.each([
    "select public.has_app_access('stretch')",
    "select public.join_app('stretch')",
    "select public.leave_app('stretch')",
    "select public.stretch_push('[]')",
    "select * from public.stretch_pull('-infinity', '')",
    'select public.stretch_pull_settings()',
    "select public.save_push_token('t', 'stretch')",
    "select public.remove_push_token('t')",
  ])('refuses who is not signed in: %s', async (sql) => {
    await expect(database.ask(undefined, sql)).rejects.toThrow(
      'permission denied',
    );
  });

  it('lets nobody give themselves access', async () => {
    const count = async () =>
      database.run('select user_id, app, revoked_at from public.app_access');
    const before = await count();

    await database.ask(
      blocked,
      'update public.app_access set revoked_at = null',
    );
    await expect(
      database.ask(
        guest,
        "insert into public.app_access (user_id, app) values (auth.uid(), 'stretch')",
      ),
    ).rejects.toThrow('row-level security');

    await expect(count()).resolves.toStrictEqual(before);
  });

  it('writes to the one who asks, whoever a row says it is about', async () => {
    await database.ask(bob, PUSH, [
      [{ ...entry, id: 'forged', user_id: ann }],
      null,
    ]);

    await expect(
      database.run(
        "select user_id from public.stretch_entries where id = 'forged'",
      ),
    ).resolves.toStrictEqual([{ user_id: bob }]);
  });

  it('keeps a blocked person from leaving and joining again', async () => {
    await expect(
      database.ask(blocked, "select public.leave_app('stretch')"),
    ).rejects.toThrow('revoked');
    await expect(
      database.ask(blocked, "select public.join_app('stretch') as is_in"),
    ).resolves.toStrictEqual([{ is_in: false }]);
  });

  it('deletes all of a person’s rows when they leave, and nobody else’s', async () => {
    await database.ask(ann, "select public.leave_app('stretch')");

    for (const table of [
      'app_access',
      'push_tokens',
      'stretch_choices',
      'stretch_entries',
      'stretch_paces',
      'stretch_profiles',
    ]) {
      const rows = await database.run<{ user_id: string }>(
        `select distinct user_id from public.${table} order by user_id`,
      );

      expect(rows.map((row) => row.user_id)).toStrictEqual([bob, blocked]);
    }
  });
});
