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

const ann = '00000000-0000-4000-8000-00000000000a';

type Row = Record<string, unknown>;

const day: Row = {
  challenge_id: 'c1',
  day: '2026-12-28',
  has_photo: false,
  id: 'one',
  source: 'daily',
  status: 'done',
  updated_at: 1,
};

/** Each kind of setting that the app has. */
const everySetting: Row = {
  comfort: { at: 1, value: 2 },
  'exclusions.goingOut': { at: 2, value: true },
  finishedAt: { at: 3, value: 1_798_482_000_000 },
  'hard.walking': { at: 4, value: false },
  hasJob: { at: 5, value: true },
  'interests.social': { at: 6, value: true },
  isEarly: { at: 7, value: false },
  journey: { at: 8, value: { id: 'courage', startedOn: '2026-12-28' } },
  'paces.2026-12-28': { at: 9, value: 3 },
  'paces.start': { at: 10, value: { day: '2026-12-21', pace: 4 } },
  reminder: { at: 11, value: { hour: 0, minute: 5 } },
  seed: { at: 0, value: 'abc' },
};

// The app's `database.test.ts` tries every order of every kind of copy, and
// compares the answers with the app's own. These say what the rules are.
describe('backing up a day', () => {
  let database: Database;

  const push = async (entries: Row[], settings: null | Row = null) => {
    await database.ask(ann, 'select public.stretch_push($1, $2)', [
      entries,
      settings,
    ]);
  };

  const read = async (): Promise<Row> => {
    const [row] = await database.ask(
      ann,
      "select * from public.stretch_pull('-infinity', '')",
    );

    return row;
  };

  const readSettings = async () => {
    const [row] = await database.ask(
      ann,
      'select public.stretch_pull_settings() as settings',
    );

    return row.settings;
  };

  beforeAll(async () => {
    database = await openDatabase();
    await database.run('insert into auth.users values ($1)', [ann]);
  });

  beforeEach(async () => {
    await database.ask(ann, "select public.join_app('stretch')");
    await database.run('delete from public.stretch_entries');
    await database.run('delete from public.stretch_profiles');
  });

  afterAll(async () => {
    await database.close();
  });

  it.each(['active', 'swapped'])(
    'keeps a finished day over a later copy that is %s',
    async (status) => {
      await push([{ ...day, note: 'Mine', updated_at: 1 }]);
      await push([{ ...day, status, updated_at: 9 }]);

      expect(await read()).toMatchObject({ note: 'Mine', status: 'done' });
    },
  );

  it('keeps a deleted day deleted when an old copy arrives late', async () => {
    await push([{ ...day, status: 'active', updated_at: 9 }]);
    await push([{ ...day, note: 'Old', updated_at: 2 }]);
    await push([{ ...day, deleted_at: 3, updated_at: 3 }]);
    await push([{ ...day, longer: 4, note: 'Old', updated_at: 2 }]);

    expect(await read()).toMatchObject({
      deleted_at: 3,
      longer: null,
      note: null,
      updated_at: 3,
    });
  });

  it('never keeps what was said about a deleted day, whatever is sent', async () => {
    await push([
      {
        ...day,
        deleted_at: 3,
        easier: true,
        finished_at: 2,
        has_photo: true,
        journey_id: 'courage',
        longer: 5,
        note: 'Gone',
        updated_at: 3,
      },
    ]);

    expect(await read()).toMatchObject({
      easier: null,
      finished_at: null,
      has_photo: false,
      journey_id: null,
      longer: null,
      note: null,
    });
  });

  it('keeps the newest note and the newest answer apart', async () => {
    await push([{ ...day, longer: 2, note: 'New', note_at: 5, updated_at: 5 }]);
    await push([
      {
        ...day,
        longer: 4,
        longer_at: 7,
        note: 'Old',
        note_at: 1,
        updated_at: 7,
      },
    ]);
    await push([{ ...day, updated_at: 8 }]);

    expect(await read()).toMatchObject({
      longer: 4,
      note: 'New',
      updated_at: 8,
    });
  });

  it('keeps an emptied note empty', async () => {
    await push([{ ...day, note: 'Words', updated_at: 1 }]);
    await push([{ ...day, note: '', updated_at: 2 }]);

    expect(await read()).toMatchObject({ note: '' });
  });

  it('gives nothing a new time of arrival that did not change', async () => {
    await push([{ ...day, note: 'Mine', updated_at: 5 }]);

    const { saved_at: first } = await read();

    await push([{ ...day, note: 'Mine', updated_at: 5 }]);
    await push([{ ...day, updated_at: 1 }]);

    expect((await read()).saved_at).toBe(first);

    await push([{ ...day, note: 'Mine', updated_at: 6 }]);

    expect((await read()).saved_at).not.toBe(first);
  });

  it('gives back every setting as it was sent, also those without a value', async () => {
    await push([], everySetting);

    await expect(readSettings()).resolves.toStrictEqual(everySetting);

    const emptied = Object.fromEntries(
      Object.keys(everySetting).map((key) => [
        key,
        {
          at: 20,
          value: /^(exclusions|hard|interests)\./u.test(key) ? false : null,
        },
      ]),
    );

    await push([], emptied);

    await expect(readSettings()).resolves.toStrictEqual(emptied);
  });

  it('knows nothing of someone who sent no settings', async () => {
    await push([day]);

    await expect(readSettings()).resolves.toBeNull();
  });

  it('joins settings one by one', async () => {
    await push([], {
      comfort: { at: 5, value: 2 },
      'interests.social': { at: 5, value: true },
      journey: { at: 9, value: { id: 'courage', startedOn: '2026-12-28' } },
    });
    await push([], {
      comfort: { at: 4, value: 3 },
      'interests.social': { at: 6, value: false },
      journey: { at: 10, value: null },
      reminder: { at: 1, value: { hour: 9, minute: 0 } },
    });

    await expect(readSettings()).resolves.toStrictEqual({
      comfort: { at: 5, value: 2 },
      'interests.social': { at: 6, value: false },
      journey: { at: 10, value: null },
      reminder: { at: 1, value: { hour: 9, minute: 0 } },
    });
  });

  it.each<[string, Row]>([
    ['a setting it does not know', { mood: { at: 20, value: 'x' } }],
    ['a comfort that does not exist', { comfort: { at: 20, value: 4 } }],
    ['a value without a time', { comfort: { value: 2 } }],
    ['half a time of day', { reminder: { at: 20, value: { hour: 9 } } }],
  ])('refuses %s, and keeps what it had', async (_what, settings) => {
    await push([], everySetting);

    await expect(push([], settings)).rejects.toThrow();
    await expect(readSettings()).resolves.toStrictEqual(everySetting);
  });

  it.each([{ status: 'lost' }, { source: 'mail' }])(
    'refuses a day that is %j',
    async (change) => {
      await expect(push([{ ...day, ...change }])).rejects.toThrow('known_');
    },
  );

  it('gives 500 days at a time, and the rest after the last one', async () => {
    await push(
      Array.from({ length: 501 }, (_, index) => ({
        ...day,
        id: `e${String(index).padStart(3, '0')}`,
      })),
    );

    const first = await database.ask<Row>(
      ann,
      "select id, saved_at from public.stretch_pull('-infinity', '')",
    );
    const last = first.at(-1);
    const rest = await database.ask<Row>(
      ann,
      `select id from public.stretch_pull(
         (select saved_at from public.stretch_entries where id = $1), $1)`,
      [last?.id],
    );

    expect(first).toHaveLength(500);
    expect(rest).toStrictEqual([{ id: 'e500' }]);
  });
});

describe('moving the settings out of one column', () => {
  it('keeps every setting of everyone', async () => {
    const database = await openDatabase('20270101000001_stretch_settings.sql');
    const people = [ann, '00000000-0000-4000-8000-00000000000b'];
    const saved = [everySetting, { seed: { at: 2, value: 'other' } }];

    await database.run('insert into auth.users select unnest($1::uuid[])', [
      people,
    ]);

    for (const [index, person] of people.entries()) {
      await database.ask(person, "select public.join_app('stretch')");
      await database.ask(person, 'select public.stretch_push($1, $2)', [
        [day],
        saved[index],
      ]);
    }

    await database.migrate();

    for (const [index, person] of people.entries()) {
      await expect(
        database.ask(
          person,
          'select public.stretch_pull_settings() as settings',
        ),
      ).resolves.toStrictEqual([{ settings: saved[index] }]);
      await expect(
        database.ask(person, 'select id from public.stretch_entries'),
      ).resolves.toStrictEqual([{ id: 'one' }]);
    }

    await database.close();
  });
});
