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
import { apps } from '../functions/_shared/apps';

const ann = '00000000-0000-4000-8000-00000000000a';
const bob = '00000000-0000-4000-8000-00000000000b';
/** Signed in to another app only. */
const guest = '00000000-0000-4000-8000-00000000000c';
/** Was a member once. */
const blocked = '00000000-0000-4000-8000-00000000000d';

type Cursor = { id: string; time: string };
type Fields = Record<string, { at: number; value: unknown }>;
type Item = { fields: Fields; id: string };

const PUSH = 'select public.perfectday_push($1)';
const PULL =
  'select id, fields, saved_at from public.perfectday_pull($1::timestamptz, $2)';

const block: Item = {
  fields: { name: { at: 5, value: 'Morning' } },
  id: 'block:morning',
};

describe('the backup of Best Day Yet', () => {
  let database: Database;

  const push = async (items: unknown, who: string = ann) =>
    database.ask(who, PUSH, [items]);

  const pull = async (
    after: Cursor = { id: '', time: '-infinity' },
    who: string | undefined = ann,
  ) =>
    database.ask<Item & { saved_at: string }>(who, PULL, [
      after.time,
      after.id,
    ]);

  const read = async () => {
    const rows = await pull();

    return rows.map(({ fields, id }) => ({ fields, id }));
  };

  beforeAll(async () => {
    database = await openDatabase();
    await database.run('insert into auth.users select unnest($1::uuid[])', [
      [ann, bob, guest, blocked],
    ]);
    await database.ask(guest, "select public.join_app('stretch')");
  });

  beforeEach(async () => {
    await database.run(
      "delete from public.app_access where app = 'perfectday'",
    );

    for (const person of [ann, bob, blocked]) {
      await database.ask(person, "select public.join_app('perfectday')");
    }

    await push([block], blocked);
    await database.run(
      'update public.app_access set revoked_at = now() where user_id = $1',
      [blocked],
    );
  });

  afterAll(async () => {
    await database.close();
  });

  describe('joining what two phones changed', () => {
    it('keeps the ticks of both', async () => {
      const id = 'run:2027-01-04:morning';

      await push([{ fields: { curtains: { at: 1, value: true } }, id }]);
      await push([{ fields: { water: { at: 2, value: true } }, id }]);

      await expect(read()).resolves.toStrictEqual([
        {
          fields: {
            curtains: { at: 1, value: true },
            water: { at: 2, value: true },
          },
          id,
        },
      ]);
    });

    it('keeps the newest change of a field, whenever it arrives', async () => {
      await push([block]);
      await push([{ ...block, fields: { name: { at: 9, value: 'Start' } } }]);
      await push([{ ...block, fields: { name: { at: 7, value: 'Late' } } }]);

      await expect(read()).resolves.toStrictEqual([
        { ...block, fields: { name: { at: 9, value: 'Start' } } },
      ]);
    });

    it('keeps what it has when both changed at the same moment', async () => {
      await push([block]);
      await push([{ ...block, fields: { name: { at: 5, value: 'Zed' } } }]);

      await expect(read()).resolves.toStrictEqual([block]);
    });

    it('joins a record that is twice in one push', async () => {
      await push([
        block,
        { ...block, fields: { why: { at: 6, value: 'Calm' } } },
      ]);

      await expect(read()).resolves.toStrictEqual([
        {
          ...block,
          fields: { ...block.fields, why: { at: 6, value: 'Calm' } },
        },
      ]);
    });

    it('can empty a field, so nothing is left of a removed block', async () => {
      await push([block]);
      await push([{ ...block, fields: { name: { at: 6, value: null } } }]);

      const rows = await database.run(
        'select fields::text as said from public.perfectday_records where user_id = $1',
        [ann],
      );

      expect(JSON.stringify(rows)).not.toContain('Morning');
    });
  });

  describe('what a phone fetches', () => {
    it('leaves out a push that changed nothing', async () => {
      await push([block]);

      const [first] = await pull();

      await push([block]);
      await push([{ ...block, fields: { name: { at: 1, value: 'Old' } } }]);

      await expect(
        pull({ id: first.id, time: first.saved_at }),
      ).resolves.toStrictEqual([]);
    });

    it('brings back a record that changed', async () => {
      await push([block, { ...block, id: 'block:night' }]);

      const last = (await pull()).at(-1);

      await push([{ ...block, fields: { name: { at: 6, value: 'New' } } }]);

      const rows = await pull({
        id: last?.id ?? '',
        time: last?.saved_at ?? '',
      });

      expect(rows.map(({ id }) => id)).toStrictEqual(['block:morning']);
    });

    it('moves forward when the server’s clock steps back', async () => {
      await push([block]);
      await database.run(
        "update public.perfectday_records set saved_at = now() + interval '1 hour' where user_id = $1",
        [ann],
      );

      const [first] = await pull();

      await push([{ ...block, id: 'block:night' }]);

      const rows = await pull({ id: first.id, time: first.saved_at });

      expect(rows.map(({ id }) => id)).toStrictEqual(['block:night']);
    });

    it('gives every record once, 500 at a time', async () => {
      const ids = Array.from({ length: 501 }, (_, index) => `run:${index}`);

      await push(ids.slice(0, 500).map((id) => ({ ...block, id })));
      await push([{ ...block, id: ids[500] }]);

      const first = await pull();
      const last = first.at(-1);
      const second = await pull({
        id: last?.id ?? '',
        time: last?.saved_at ?? '',
      });

      expect(first).toHaveLength(500);
      expect([...first, ...second].map(({ id }) => id).sort()).toStrictEqual(
        [...ids].sort(),
      );
    });
  });

  it('brings three phones to the same state, in whatever order they sync', async () => {
    // The same numbers each time, so a failure can be repeated.
    let seed = 7;
    const pick = (count: number) => {
      seed = (seed * 48_271) % 2_147_483_647;

      return seed % count;
    };
    const phones = Array.from({ length: 3 }, () => ({
      after: undefined as Cursor | undefined,
      fields: {} as Fields,
      unsent: {} as Fields,
    }));
    const sync = async (phone: (typeof phones)[number]) => {
      for (const row of await pull(phone.after)) {
        phone.after = { id: row.id, time: row.saved_at };

        for (const [key, field] of Object.entries(row.fields)) {
          // On a tie the phone takes the account's, which never gives way.
          if (field.at >= (phone.fields[key]?.at ?? 0)) {
            phone.fields[key] = field;
          }
        }
      }

      await push([{ fields: phone.unsent, id: 'block:morning' }]);
      phone.unsent = {};
    };

    for (let round = 0; round < 150; round += 1) {
      const phone = phones[pick(3)];

      if (pick(3) === 0) {
        await sync(phone);
      } else {
        const key = `step${pick(4)}`;
        // Clocks that differ, and never go back on one phone.
        const at = Math.max(
          Math.floor(round / 10) + pick(3),
          (phone.fields[key]?.at ?? 0) + 1,
        );
        const field = { at, value: pick(1000) };

        phone.fields[key] = field;
        phone.unsent[key] = field;
      }
    }

    for (const phone of [...phones, ...phones]) {
      await sync(phone);
    }

    const [saved] = await read();

    expect(Object.keys(saved.fields)).toHaveLength(4);

    for (const phone of phones) {
      expect(phone.fields).toStrictEqual(saved.fields);
    }
  });

  describe('what it refuses', () => {
    it.each([
      ['no list', { ...block }],
      ['no fields', [{ id: 'block:morning' }]],
      ['no ID', [{ fields: {} }]],
      ['an ID without a kind', [{ ...block, id: 'morning' }]],
      ['an ID that is too long', [{ ...block, id: `run:${'x'.repeat(101)}` }]],
      ['fields in a list', [{ ...block, fields: [] }]],
      ['a field without a time', [{ ...block, fields: { a: { value: 1 } } }]],
      ['a field without a value', [{ ...block, fields: { a: { at: 1 } } }]],
      [
        'a time that is text',
        [{ ...block, fields: { a: { at: '1', value: 1 } } }],
      ],
      ['a time in parts', [{ ...block, fields: { a: { at: 1.5, value: 1 } } }]],
      ['a plain value', [{ ...block, fields: { a: 1 } }]],
      [
        'a record that is too big',
        [
          {
            ...block,
            fields: { why: { at: 1, value: 'x'.repeat(33_000) } },
          },
        ],
      ],
      [
        'too many records',
        Array.from({ length: 501 }, (_, index) => ({
          ...block,
          id: `run:${index}`,
        })),
      ],
    ])('%s, and saves nothing', async (_what, items) => {
      await expect(push(items)).rejects.toThrow();
      await expect(read()).resolves.toStrictEqual([]);
    });
  });

  describe('who can reach it', () => {
    it('gives each person their own records only', async () => {
      await push([block]);
      await push([{ ...block, id: 'block:night' }], bob);

      await expect(
        database.ask(ann, 'select user_id, id from public.perfectday_records'),
      ).resolves.toStrictEqual([{ id: 'block:morning', user_id: ann }]);
      await expect(read()).resolves.toStrictEqual([block]);
    });

    it.each([
      { asker: guest, who: 'someone who never joined' },
      { asker: blocked, who: 'someone who was blocked' },
    ])('gives nothing to $who', async ({ asker }) => {
      await expect(pull(undefined, asker)).resolves.toStrictEqual([]);
      await expect(push([block], asker)).rejects.toThrow(
        'No access to this app',
      );
    });

    it.each([
      "insert into public.perfectday_records (user_id, id, fields, saved_at) values (auth.uid(), 'block:x', '{}', now())",
      "update public.perfectday_records set fields = '{}'",
      'delete from public.perfectday_records',
      "select public.perfectday_join('{}', '{}')",
      "select public.perfectday_is_fields('{}')",
    ])('lets nobody go around the functions: %s', async (sql) => {
      for (const asker of [undefined, ann, blocked]) {
        await expect(database.ask(asker, sql)).rejects.toThrow(
          'permission denied',
        );
      }
    });

    it.each([
      "select public.perfectday_push('[]')",
      "select * from public.perfectday_pull('-infinity', '')",
      'select * from public.perfectday_records',
    ])('refuses who is not signed in: %s', async (sql) => {
      await expect(database.ask(undefined, sql)).rejects.toThrow(
        'permission denied',
      );
    });

    it('deletes everything when someone leaves, and nothing of Oddquest', async () => {
      await database.ask(ann, "select public.join_app('stretch')");
      await database.ask(ann, 'select public.stretch_push($1, $2)', [
        [],
        { seed: { at: 1, value: 'x' } },
      ]);
      await push([block]);
      await push([block], bob);

      await expect(
        database.ask(
          ann,
          "select public.leave_app('perfectday') as is_login_needed",
        ),
      ).resolves.toStrictEqual([{ is_login_needed: true }]);

      await expect(
        database.run(
          'select user_id from public.perfectday_records order by user_id',
        ),
      ).resolves.toStrictEqual([{ user_id: bob }, { user_id: blocked }]);
      await expect(
        database.run('select user_id from public.stretch_profiles'),
      ).resolves.toStrictEqual([{ user_id: ann }]);
    });
  });

  it('knows the same apps as the server functions', async () => {
    const rows = await database.run<{ id: string }>(
      'select id from public.apps order by id',
    );

    expect(rows.map(({ id }) => id)).toStrictEqual([...apps.keys()].sort());
  });
});
