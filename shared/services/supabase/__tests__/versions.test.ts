/** @jest-environment @shared/services/testing/database-environment */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from '@jest/globals';
import { type Database, openDatabase } from '../../src/testing/database';

const STORE = 'https://apps.apple.com/us/app/id1';
const SAVE = `insert into public.app_versions (app, platform, minimum, latest, store_url)
  values ($1, $2, $3, $4, $5)`;

describe('which versions of an app may open', () => {
  let database: Database;

  const ask = async (
    version: string,
    { app = 'stretch', platform = 'ios' } = {},
  ) => {
    const [{ update }] = await database.ask<{ update: unknown }>(
      undefined,
      'select public.get_app_update($1, $2, $3) as update',
      [app, platform, version],
    );

    return update;
  };

  beforeAll(async () => {
    database = await openDatabase();
  });

  beforeEach(async () => {
    await database.run('delete from public.app_versions');
    await database.run('delete from public.app_version_checks');
    await database.run(SAVE, ['stretch', 'ios', '1.2.0', '1.10.0', STORE]);
  });

  afterAll(async () => {
    await database.close();
  });

  it.each([
    ['0.9.9', 'required'],
    ['1.1.99', 'required'],
    ['1.2.0', 'optional'],
    // By number, because as text it would come after 1.10.0.
    ['1.9.0', 'optional'],
  ])('tells version %s that an update is %s', async (version, status) => {
    await expect(ask(version)).resolves.toStrictEqual({
      latest: '1.10.0',
      status,
      store_url: STORE,
    });
  });

  it.each(['1.10.0', '1.10.1', '2.0.0'])(
    'asks nothing of version %s',
    async (version) => {
      await expect(ask(version)).resolves.toBeNull();
    },
  );

  it.each(['', '1', '1.0', '1.0.0-beta', '99999999999.0.0', 'x'])(
    'locks nobody out for a version it can’t read: "%s"',
    async (version) => {
      await expect(ask(version)).resolves.toBeNull();
    },
  );

  it('asks nothing of other apps and phones', async () => {
    await expect(ask('0.0.1', { app: 'legacy' })).resolves.toBeNull();
    await expect(ask('0.0.1', { platform: 'android' })).resolves.toBeNull();
  });

  it.each([
    ['a latest version that may not open', ['2.0.0', '1.0.0', STORE]],
    ['a version that is not three numbers', ['1.0', '1.0.0', STORE]],
    ['another website', ['1.0.0', '1.0.0', 'https://example.com/']],
  ])('refuses %s', async (_, values) => {
    await expect(
      database.run(SAVE, ['legacy', 'ios', ...values]),
    ).rejects.toThrow('violates check constraint');
  });

  it('counts how often each version asks in a day', async () => {
    await ask('1.0.0');
    await ask('1.0.0');
    await ask('2.0.0');
    await ask('x');
    await ask('1.0.0', { app: 'unknown' });
    await ask('1.0.0', { platform: 'web' });

    await expect(
      database.run(
        `select app, platform, version, checks from public.app_version_checks
         where day = (now() at time zone 'utc')::date order by version`,
      ),
    ).resolves.toStrictEqual([
      { app: 'stretch', checks: 2, platform: 'ios', version: '1.0.0' },
      { app: 'stretch', checks: 1, platform: 'ios', version: '2.0.0' },
    ]);
  });

  it('lets nobody fill the table with made-up versions', async () => {
    await database.run(
      `select public.get_app_update('stretch', 'ios', '9.0.' || number)
       from generate_series(1, 150) as number`,
    );

    await expect(ask('1.0.0')).resolves.toMatchObject({ status: 'required' });
    await expect(
      database.run(
        'select count(*)::int as rows from public.app_version_checks',
      ),
    ).resolves.toStrictEqual([{ rows: 100 }]);
  });

  it('lets apps change nothing', async () => {
    for (const sql of [
      'select * from public.app_versions',
      'select * from public.app_version_checks',
      'delete from public.app_version_checks',
      "update public.app_versions set minimum = '0.0.0'",
      'delete from public.app_versions',
    ]) {
      await expect(database.ask(undefined, sql)).rejects.toThrow(
        'permission denied',
      );
    }
  });
});
