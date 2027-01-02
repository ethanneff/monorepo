/** @jest-environment @shared/services/testing/database-environment */
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { type Database } from '@shared/services/testing/database';
import { getDoneDays } from '@/rules/blocks';
import { services } from '@/services';
import { useDay } from '@/store/store';
import { openServer, server } from '@/testing/account';
import { pickUp, putAside } from '@/testing/phone';
import { finishOn, MONDAY, startOver, travel } from '@/testing/time';
import { deleteEverything, signIn, signOut, tryToSync } from '../account';
import { OtherAccountError } from '../otherAccountError';
import { useStatus } from '../status';

jest.mock('../client', () => ({
  supabase:
    jest.requireActual<typeof import('@/testing/account')>('@/testing/account')
      .client,
}));

const ann = '00000000-0000-4000-8000-00000000000a';
const bob = '00000000-0000-4000-8000-00000000000b';
const get = () => useDay.getState();

const arrive = async (who: string): Promise<'done' | 'waiting'> => {
  server.who = who;
  jest
    .spyOn(services.auth, 'verifyCode')
    .mockResolvedValue({ email: 'someone@example.com', id: who });

  return signIn('someone@example.com', '123456');
};

describe('the backup', () => {
  // eslint-disable-next-line init-declarations -- it opens before all tests
  let database: Database;

  beforeAll(async () => {
    database = await openServer([ann, bob]);
  });

  beforeEach(async () => {
    server.isOffline = false;
    await database.run('delete from public.app_access');

    await database.ask(ann, "select public.join_app('perfectday')");
    await database.ask(bob, "select public.join_app('perfectday')");

    jest.spyOn(services.auth, 'signOut').mockResolvedValue(undefined);
    jest.spyOn(services.auth, 'deleteAccount').mockImplementation(async () => {
      await database.ask(server.who, "select public.leave_app('perfectday')");
    });
    useStatus.setState({ problem: undefined, user: null });
    startOver();
  });

  afterAll(async () => {
    await database.close();
  });

  it('brings everything to a new phone, as it was', async () => {
    finishOn([0, 1, 2]);
    get().actions.editBlock('morning', {
      remindAt: { hour: 6, minute: 45 },
      why: 'Calm 🌅',
    });
    get().actions.choose(MONDAY, { blockId: 'morning', choice: 'keep' });
    get().actions.finishReview(MONDAY);

    await expect(arrive(ann)).resolves.toBe('done');

    const before = putAside();

    // A new phone, where the person has already met a fresh pet.
    startOver();
    await arrive(ann);

    const after = putAside();

    expect(before.unsent).toStrictEqual({});
    expect({
      ...after,
      addedOn: undefined,
      synced: undefined,
      ticks: new Set(after.ticks),
    }).toStrictEqual({
      ...before,
      addedOn: undefined,
      synced: undefined,
      ticks: new Set(before.ticks),
    });
  });

  it.each([
    { first: 'morning-water', second: 'morning-curtains' },
    { first: 'morning-curtains', second: 'morning-water' },
  ])(
    'keeps both ticks when two offline phones tick $first, then $second',
    async ({ first, second }) => {
      await arrive(ann);

      const start = putAside();

      travel(MONDAY, 8);
      get().actions.tick(first);

      const other = putAside();

      pickUp(start);
      travel(MONDAY, 9);
      get().actions.tick(second);
      await tryToSync();
      pickUp(other);
      await tryToSync();

      expect(getDoneDays(get())).toStrictEqual([MONDAY]);
    },
  );

  it('keeps the days of a phone that was used before signing in', async () => {
    finishOn([0, 1]);
    await arrive(ann);
    startOver();
    finishOn([2]);
    await arrive(ann);

    expect(getDoneDays(get())).toHaveLength(3);
  });

  it('sends more than 500 rows, each after the one it belongs to', async () => {
    finishOn(Array.from({ length: 300 }, (_, index) => index));
    server.requests.length = 0;

    await expect(arrive(ann)).resolves.toBe('done');

    const pushes = server.requests.filter((name) => name === 'perfectday_push');
    const rows = await database.run(
      'select count(*)::int as count from public.perfectday_ticks',
    );

    expect(pushes).toHaveLength(2);
    expect(rows).toStrictEqual([{ count: 600 }]);
  });

  it('waits while offline, and sends it later', async () => {
    await arrive(ann);
    server.isOffline = true;
    get().actions.tick('morning-water');

    await expect(tryToSync()).resolves.toBe('waiting');
    expect(useStatus.getState().problem).toBe('offline');

    server.isOffline = false;

    await expect(tryToSync()).resolves.toBe('done');
    expect(get().unsent).toStrictEqual({});
  });

  it('never mixes the days of two people', async () => {
    await arrive(ann);

    await expect(arrive(bob)).rejects.toThrow(OtherAccountError);
    expect(get().owner).toBe(ann);
  });

  it('empties the phone after signing out, but not before all was sent', async () => {
    await arrive(ann);
    server.isOffline = true;
    get().actions.tick('morning-water');

    await expect(signOut()).resolves.toBe('unsent');
    expect(Object.keys(get().blocks)).toStrictEqual(['morning']);

    server.isOffline = false;

    await expect(signOut()).resolves.toBe('done');
    expect(get().blocks).toStrictEqual({});
  });

  it('deletes all of it, on the server too', async () => {
    finishOn([0]);
    await arrive(ann);
    await deleteEverything();

    const rows = await database.run(
      'select user_id from public.perfectday_blocks',
    );

    expect(rows).toStrictEqual([]);
    expect(get().owner).toBeUndefined();
    expect(get().blocks).toStrictEqual({});
  });

  it('keeps the phone as it is when the server could not delete', async () => {
    await arrive(ann);
    jest
      .spyOn(services.auth, 'deleteAccount')
      .mockRejectedValue(new Error('no'));

    await expect(deleteEverything()).rejects.toThrow('no');
    expect(Object.keys(get().blocks)).toStrictEqual(['morning']);
  });

  it('sends a removed block without anything that was written', async () => {
    const id = String(
      get().actions.addOwnBlock({ name: 'Marker', steps: ['Marker'] }),
    );

    await arrive(ann);
    get().actions.removeBlock(id);
    await tryToSync();

    const rows = await database.run(
      'select b.name, s.name as step from public.perfectday_blocks b join public.perfectday_steps s on s.block_id = b.id',
    );

    expect(JSON.stringify(rows)).not.toContain('Marker');
  });

  it('sends all of it again after another phone deleted the backup', async () => {
    finishOn([0]);
    await arrive(ann);
    await database.ask(ann, "select public.leave_app('perfectday')");
    await database.ask(ann, "select public.join_app('perfectday')");
    await arrive(ann);

    const rows = await database.run(
      'select count(*)::int as count from public.perfectday_steps',
    );

    expect(rows).toStrictEqual([{ count: 5 }]);

    get().actions.tick('morning-water');

    await expect(tryToSync()).resolves.toBe('done');
  });

  it('empties a phone whose session ended, and leaves the backup', async () => {
    await arrive(ann);
    useStatus.setState({ user: null });
    await deleteEverything();

    const rows = await database.run('select id from public.perfectday_blocks');

    expect(get().blocks).toStrictEqual({});
    expect(rows).toStrictEqual([{ id: 'morning' }]);
  });

  it('empties the phone when only the answer of the server was lost', async () => {
    await arrive(ann);
    jest.spyOn(services.auth, 'deleteAccount').mockImplementation(async () => {
      await database.ask(ann, "select public.leave_app('perfectday')");
      throw new Error('lost');
    });
    await deleteEverything();

    expect(get().blocks).toStrictEqual({});
  });
});
