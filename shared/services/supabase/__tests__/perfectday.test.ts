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

type Part =
  'blocks' | 'profiles' | 'review_choices' | 'reviews' | 'steps' | 'ticks';
type Pulled = Record<Part, Row[]> & { is_last: boolean; revision: number };
type Row = Record<string, unknown>;

const tables = [
  'perfectday_blocks',
  'perfectday_profiles',
  'perfectday_review_choices',
  'perfectday_reviews',
  'perfectday_steps',
  'perfectday_ticks',
];

/** A moment on a phone, as the database writes it. */
const at = (second: number) =>
  `2027-01-04T07:00:${String(second).padStart(2, '0')}+00:00`;

const profile: Row = {
  has_pet: true,
  next_block_from: null,
  pet_name: 'Sunny',
  updated_at: at(5),
};
const block: Row = {
  id: 'morning',
  name: null,
  position: 0,
  remind_at: '07:00:00',
  started_on: '2027-01-04',
  starts_when: null,
  state: 'learning',
  updated_at: at(5),
  weekdays: [0, 3],
  why: 'Calm days',
};
const step: Row = {
  block_id: 'morning',
  id: 'morning-water',
  is_core: true,
  name: null,
  position: 0,
  state: 'active',
  updated_at: at(5),
  why: null,
};
const tick: Row = {
  day: '2027-01-04',
  is_done: true,
  step_id: 'morning-water',
  updated_at: at(5),
  was_core: true,
};
const review: Row = {
  finished_at: null,
  updated_at: at(5),
  week: '2027-01-04',
};
const choice: Row = {
  block_id: 'morning',
  choice: 'remove_step',
  step_id: 'morning-water',
  updated_at: at(5),
  week: '2027-01-04',
};
const everything = {
  blocks: [block],
  profiles: [profile],
  review_choices: [choice],
  reviews: [review],
  steps: [step],
  ticks: [tick],
};

describe('the backup of Best Day Yet', () => {
  let database: Database;

  const push = async (changes: unknown, who: string = ann) =>
    database.ask(who, 'select public.perfectday_push($1)', [changes]);

  const pull = async (after = 0, who: string = ann): Promise<Pulled> => {
    const [row] = await database.ask<{ pulled: Pulled }>(
      who,
      'select public.perfectday_pull($1) as pulled',
      [after],
    );

    return row.pulled;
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

    await push(everything, blocked);
    await database.run(
      'update public.app_access set revoked_at = now() where user_id = $1',
      [blocked],
    );
  });

  afterAll(async () => {
    await database.close();
  });

  it('refuses days that no week has, and takes a block without any', async () => {
    await expect(
      push({ blocks: [{ ...block, weekdays: [7] }] }),
    ).rejects.toThrow('weekdays');
    await expect(
      push({ blocks: [{ ...block, weekdays: [] }] }),
    ).rejects.toThrow('weekdays');

    await push({ blocks: [{ ...block, weekdays: null }] });

    await expect(pull()).resolves.toMatchObject({
      blocks: [{ id: 'morning', weekdays: null }],
    });
  });

  it('gives back everything that was sent', async () => {
    await push(everything);

    await expect(pull()).resolves.toStrictEqual({
      ...everything,
      is_last: true,
      revision: expect.any(Number),
    });
  });

  describe('joining what two phones changed', () => {
    it('keeps the ticks of both', async () => {
      const other = { ...step, id: 'morning-curtains' };

      await push({ blocks: [block], steps: [step, other] });
      await push({ ticks: [tick] });
      await push({ ticks: [{ ...tick, step_id: 'morning-curtains' }] });

      const { ticks } = await pull();

      expect(ticks.map((row) => row.step_id)).toStrictEqual([
        'morning-curtains',
        'morning-water',
      ]);
    });

    it.each([
      ['profiles', { pet_name: 'Ray' }],
      ['blocks', { why: 'Energy' }],
      ['steps', { is_core: false }],
      ['ticks', { is_done: false }],
      ['reviews', { finished_at: at(9) }],
      ['review_choices', { choice: 'keep', step_id: null }],
    ] as const)(
      'keeps the newest change in %s, whenever it arrives',
      async (part, change) => {
        const [first] = everything[part];
        const newest = { ...first, ...change, updated_at: at(9) };

        await push(everything);
        await push({ [part]: [newest] });
        await push({ [part]: [{ ...first, updated_at: at(7) }] });

        await expect(pull()).resolves.toMatchObject({ [part]: [newest] });
      },
    );

    it('keeps what it has when both changed at the same moment', async () => {
      await push({ blocks: [block] });
      await push({ blocks: [{ ...block, why: 'Zeal' }] });

      await expect(pull()).resolves.toMatchObject({ blocks: [block] });
    });

    it('takes the newest of a row that is twice in one push', async () => {
      const newest = { ...block, updated_at: at(8), why: 'Energy' };

      await push({ blocks: [newest, block] });

      await expect(pull()).resolves.toMatchObject({ blocks: [newest] });
    });

    it('keeps the days of a removed block, and nothing the person wrote', async () => {
      await push(everything);
      await push({
        blocks: [
          {
            ...block,
            remind_at: null,
            state: 'removed',
            updated_at: at(9),
            why: null,
          },
        ],
      });

      const rows = await database.run(
        'select * from public.perfectday_blocks where user_id = $1',
        [ann],
      );

      expect(JSON.stringify(rows)).not.toContain('Calm days');
      await expect(pull()).resolves.toMatchObject({ ticks: [tick] });
    });
  });

  describe('what a phone fetches', () => {
    it('leaves out a push that changed nothing', async () => {
      await push(everything);

      const { revision } = await pull();

      await push(everything);
      await push({ blocks: [{ ...block, updated_at: at(1), why: 'Old' }] });

      await expect(pull(revision)).resolves.toStrictEqual({
        blocks: [],
        is_last: true,
        profiles: [],
        review_choices: [],
        reviews: [],
        revision,
        steps: [],
        ticks: [],
      });
    });

    it('brings only what changed since the last look', async () => {
      await push(everything);

      const { revision } = await pull();
      const newest = { ...tick, is_done: false, updated_at: at(9) };

      await push({ ticks: [newest] });

      await expect(pull(revision)).resolves.toMatchObject({
        blocks: [],
        steps: [],
        ticks: [newest],
      });
    });

    it('gives every row once, and never a part of a push', async () => {
      const getTicks = (from: number, count: number) =>
        Array.from({ length: count }, (_, index) => ({
          ...tick,
          day: new Date(Date.UTC(2020, 0, from + index))
            .toISOString()
            .slice(0, 10),
        }));

      await push({ blocks: [block], steps: [step] });
      await push({ ticks: getTicks(1, 400) });
      await push({ ticks: getTicks(401, 400) });
      await push({ ticks: getTicks(801, 1) });

      const first = await pull();
      const second = await pull(first.revision);

      expect([first.ticks.length, first.is_last]).toStrictEqual([800, false]);
      expect([second.ticks.length, second.is_last]).toStrictEqual([1, true]);
    });
  });

  it('brings three phones to the same state, in whatever order they sync', async () => {
    // The same numbers each time, so a failure can be repeated.
    let seed = 7;
    const pick = (count: number) => {
      seed = (seed * 48_271) % 2_147_483_647;

      return seed % count;
    };
    const ids = ['a', 'b', 'c', 'd'];

    await push({ blocks: [block], steps: ids.map((id) => ({ ...step, id })) });

    const phones = Array.from({ length: 3 }, () => ({
      revision: 0,
      ticks: {} as Record<string, Row>,
      unsent: {} as Record<string, Row>,
    }));
    const getTime = (row?: Row) => String(row?.updated_at ?? '');
    const sync = async (phone: (typeof phones)[number]) => {
      const { revision, ticks } = await pull(phone.revision);

      phone.revision = revision;

      for (const row of ticks) {
        const id = String(row.step_id);

        // On a tie the phone takes the account's, which never gives way.
        if (getTime(row) >= getTime(phone.ticks[id])) {
          phone.ticks[id] = row;
        }
      }

      await push({ ticks: Object.values(phone.unsent) });
      phone.unsent = {};
    };

    for (let round = 0; round < 150; round += 1) {
      const phone = phones[pick(3)];

      if (pick(3) === 0) {
        await sync(phone);
      } else {
        const id = ids[pick(4)];
        const last = Number(getTime(phone.ticks[id]).slice(17, 19));
        // Clocks that differ, and never go back on one phone.
        const time = Math.max(Math.floor(round / 10) + pick(3), last + 1);
        const row = {
          ...tick,
          is_done: pick(2) === 0,
          step_id: id,
          updated_at: at(time),
          was_core: pick(2) === 0,
        };

        phone.ticks[id] = row;
        phone.unsent[id] = row;
      }
    }

    for (const phone of [...phones, ...phones]) {
      await sync(phone);
    }

    const { ticks } = await pull();

    expect(ticks).toHaveLength(4);

    for (const phone of phones) {
      expect(ids.map((id) => phone.ticks[id])).toStrictEqual(ticks);
    }
  });

  describe('what it refuses', () => {
    it.each<[string, unknown]>([
      ['a list', [block]],
      ['a table it does not know', { moods: [] }],
      ['a row that is not in a list', { blocks: block }],
      ['a block without a time', { blocks: [{ ...block, updated_at: null }] }],
      ['a state it does not know', { blocks: [{ ...block, state: 'lost' }] }],
      [
        'a removed block that still says something',
        { blocks: [{ ...block, state: 'removed' }] },
      ],
      [
        'a text that is too long',
        { blocks: [{ ...block, why: 'x'.repeat(1001) }] },
      ],
      ['an empty name', { blocks: [{ ...block, name: '' }] }],
      ['a step of no block', { steps: [step] }],
      [
        'a tick of no step',
        { blocks: [block], ticks: [{ ...tick, step_id: 'nothing' }] },
      ],
      [
        'a week that starts on a Tuesday',
        { reviews: [{ ...review, week: '2027-01-05' }] },
      ],
      [
        'a choice about a step that names none',
        { ...everything, review_choices: [{ ...choice, step_id: null }] },
      ],
      [
        'too many rows',
        {
          blocks: Array.from({ length: 501 }, (_, index) => ({
            ...block,
            id: `own-${index}`,
          })),
        },
      ],
    ])('%s, and saves nothing', async (_what, changes) => {
      await expect(push(changes)).rejects.toThrow();
      await expect(pull()).resolves.toMatchObject({
        blocks: [],
        reviews: [],
        steps: [],
      });
    });
  });

  describe('who can reach it', () => {
    it('gives each person their own rows only', async () => {
      await push(everything);
      await push({ ...everything, profiles: [] }, bob);
      await push({ profiles: [{ ...profile, user_id: ann }] }, bob);

      for (const table of tables) {
        const rows = await database.ask(
          ann,
          `select user_id from public.${table}`,
        );

        expect({ rows, table }).toStrictEqual({
          rows: [{ user_id: ann }],
          table,
        });
      }

      await expect(pull()).resolves.toMatchObject(everything);
    });

    it.each([
      { asker: guest, who: 'someone who never joined' },
      { asker: blocked, who: 'someone who was blocked' },
    ])('gives nothing to $who', async ({ asker }) => {
      await expect(pull(0, asker)).resolves.toMatchObject({
        blocks: [],
        profiles: [],
        revision: 0,
        ticks: [],
      });
      await expect(push(everything, asker)).rejects.toThrow(
        'No access to this app',
      );
    });

    it.each([
      ...tables.flatMap((table) => [
        `insert into public.${table} default values`,
        `update public.${table} set updated_at = now()`,
        `delete from public.${table}`,
      ]),
      "select nextval('public.perfectday_revisions')",
    ])('lets nobody go around the functions: %s', async (sql) => {
      for (const asker of [undefined, ann, blocked]) {
        await expect(database.ask(asker, sql)).rejects.toThrow(
          'permission denied',
        );
      }
    });

    it.each([
      "select public.perfectday_push('{}')",
      'select public.perfectday_pull(0)',
      ...tables.map((table) => `select * from public.${table}`),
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
      await push(everything);
      await push(everything, bob);

      await expect(
        database.ask(
          ann,
          "select public.leave_app('perfectday') as is_login_needed",
        ),
      ).resolves.toStrictEqual([{ is_login_needed: true }]);

      for (const table of tables) {
        const rows = await database.run(
          `select user_id from public.${table} order by user_id`,
        );

        expect({ rows, table }).toStrictEqual({
          rows: [{ user_id: bob }, { user_id: blocked }],
          table,
        });
      }

      await expect(
        database.ask(ann, "select public.has_app_access('stretch') as is_in"),
      ).resolves.toStrictEqual([{ is_in: true }]);
      await expect(
        database.run(
          'select count(*)::int as count from public.stretch_profiles',
        ),
      ).resolves.toStrictEqual([{ count: 1 }]);
    });
  });

  it('knows the same apps as the server functions', async () => {
    const rows = await database.run<{ id: string }>(
      'select id from public.apps order by id',
    );

    expect(rows.map(({ id }) => id)).toStrictEqual([...apps.keys()].sort());
  });
});
