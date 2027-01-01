/** @jest-environment @shared/services/testing/database-environment */
import { afterAll, describe, expect, it } from '@jest/globals';
import { openDatabase } from '@shared/services/testing/database';
import { makeEntry } from '@/rules/testing';
import { joinSettings } from '@/store/settings';
import { type Settings } from '@/store/types';
import { type Entry } from '@/types';
import { joinEntries, mergeEntries } from '../entries';
import { type Row, toEntry, toRow } from '../rows';

const make = (changes: Partial<Entry>): Entry =>
  makeEntry('2026-12-28', { challengeId: 'c1', id: 'a', ...changes });

const HALF = String.fromCodePoint(0xd8_3d, 0);

/** Every way one day can look on a phone. */
const kinds: Record<string, Partial<Entry>> = {
  answered: { finishedAt: 1, longer: 2 },
  bare: { finishedAt: 1 },
  deleted: { deletedAt: 1 },
  easier: {
    easier: true,
    finishedAt: 2,
    longer: 5,
    note: 'Easy 🌅',
    photoElsewhere: true,
  },
  emptied: { finishedAt: 1, longer: 4, longerAt: 1, note: '' },
  open: { challengeId: 'c2', status: 'active' },
  putBack: { deletedAt: 1, status: 'active' },
  swapped: { status: 'swapped' },
  // With half an emoji in it, which Postgres refuses.
  written: {
    finishedAt: 1,
    longer: 4,
    longerAt: 1,
    note: `ﬁrst ${HALF}words`,
  },
};

const copies = Object.values(kinds).flatMap((kind) =>
  [1, 2, 3].map((updatedAt) => make({ ...kind, updatedAt })),
);
const pairs = copies.flatMap((a) => copies.map((b) => [a, b] as const));

const orders = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
] as const;

const toText = (entry: Entry): string => JSON.stringify(toRow(entry));

/** The rules, said once more for all copies together instead of two by two. */
const judge = (all: Entry[]): Partial<Row> => {
  const done = all.filter(({ status }) => status === 'done');

  if (done.length === 0) {
    return { longer: null, note: null };
  }

  const last = Math.max(...done.map(({ updatedAt }) => updatedAt));
  const deleted = Math.max(
    0,
    ...done
      .filter(({ deletedAt }) => deletedAt !== undefined)
      .map(({ updatedAt }) => updatedAt),
  );
  const hasNote = done.some(
    ({ note, updatedAt }) => note !== undefined && updatedAt > deleted,
  );

  return {
    status: 'done',
    updated_at: last,
    ...(deleted === last
      ? { deleted_at: 1, longer: null, note: null }
      : { deleted_at: null, ...(!hasNote && { note: null }) }),
  };
};

const isAs = (row: Row, wanted: Partial<Row>): boolean =>
  Object.entries(wanted).every(
    ([key, value]) => row[key as keyof Row] === value,
  );

/** Whether every phone shows the same day, and the one it should be. */
const areAll = (days: Entry[], wanted: Partial<Row>): boolean =>
  days.every(
    (day) => toText(day) === toText(days[0]) && isAs(toRow(day), wanted),
  );

/** Lets phones reach the account one after the other, twice. */
const syncAll = (phones: Entry[], order: readonly number[]): Entry[] => {
  const days = [...phones];
  let account: Entry[] = [];

  for (const phone of [...order, ...order]) {
    const [mine] = mergeEntries(
      [days[phone]],
      account.map((day) => toEntry(toRow(day))),
    );

    days[phone] = mine;
    account = [joinEntries(mine, account.at(0) ?? mine)];
  }

  return days;
};

const cross = <Item>(items: Item[]): [Item, Item, Item][] =>
  items.flatMap((a) =>
    items.flatMap((b) => items.map((c): [Item, Item, Item] => [a, b, c])),
  );

const settings: Settings[] = [
  {},
  ...[1, 2].flatMap((at) =>
    [
      2,
      'b',
      null,
      true,
      { hour: 9, minute: 0 },
      { id: 'ab', startedOn: 'x' },
    ].map((value): Settings => ({
      [`only ${at}`]: { at, value },
      one: { at, value },
    })),
  ),
];

describe('phones that meet in any order', () => {
  const opening = openDatabase();

  afterAll(async () => {
    const database = await opening;

    await database.close();
  });

  // Joining gives one answer for any number of phones, in any order, and however
  // often a copy comes again, once these three hold for every copy.
  it('end with the same day: 27 copies, 729 pairs, and 19,683 threes', () => {
    expect(
      copies.filter((a) => {
        const once = joinEntries(a, a);

        return toText(joinEntries(once, a)) !== toText(once);
      }),
    ).toStrictEqual([]);
    expect(
      pairs.filter(([one, two]) => {
        const turned = joinEntries(two, one);

        return toText(joinEntries(one, two)) !== toText(turned);
      }),
    ).toStrictEqual([]);
    expect(
      cross(copies).filter(
        ([a, b, c]) =>
          toText(joinEntries(joinEntries(a, b), c)) !==
          toText(joinEntries(a, joinEntries(b, c))),
      ),
    ).toStrictEqual([]);
  });

  it('agree after syncing, and none brings back what another deleted', () => {
    const runs = cross(Object.values(kinds)).flatMap((threeKinds) =>
      orders.flatMap((times) =>
        orders.map((order) => ({
          order,
          phones: threeKinds.map((kind, index) =>
            make({ ...kind, updatedAt: times[index] + 1 }),
          ),
        })),
      ),
    );

    expect(runs).toHaveLength(26_244);
    expect(
      runs.filter(
        ({ order, phones }) => !areAll(syncAll(phones, order), judge(phones)),
      ),
    ).toStrictEqual([]);
  });

  it('get the same answer from the database, for every pair', async () => {
    const database = await opening;
    const rows = await database.run<{ joined: Row }>(
      `select to_jsonb(public.stretch_join(a, b)) as joined
       from jsonb_array_elements($1) with ordinality as pair (value, place),
         jsonb_populate_record(null::public.stretch_entries, value -> 0) as a,
         jsonb_populate_record(null::public.stretch_entries, value -> 1) as b
       order by place`,
      [pairs.map(([a, b]) => [toRow(a), toRow(b)])],
    );

    expect(rows.map(({ joined }) => toText(toEntry(joined)))).toStrictEqual(
      pairs.map(([a, b]) => toText(joinEntries(a, b))),
    );
  });

  it('end with the same settings, here and in the database', async () => {
    const twos = settings.flatMap((a) => settings.map((b) => [a, b] as const));
    const here = twos.map(([a, b]) => joinSettings(a, b));

    expect(twos.map(([one, two]) => joinSettings(two, one))).toStrictEqual(
      here,
    );

    const threes = cross(settings);

    expect(
      threes.map(([a, b, c]) => joinSettings(joinSettings(a, b), c)),
    ).toStrictEqual(
      threes.map(([a, b, c]) => joinSettings(a, joinSettings(b, c))),
    );

    const database = await opening;
    const rows = await database.run<{ joined: Settings }>(
      `select public.stretch_join_settings(value -> 0, value -> 1) as joined
       from jsonb_array_elements($1) with ordinality as pair (value, place)
       order by place`,
      [twos],
    );

    expect(rows.map(({ joined }) => joined)).toStrictEqual(here);
  });
});
