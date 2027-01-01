import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { Image } from 'expo-image';
import { services, supabase } from '@/testing/accountServices';
import { clearBackend } from '@/testing/backend';
import { standIn } from '@/testing/purchases';
import { deleteEverything } from '../account';
import { syncNow } from '../sync';
import { enter, get, getNotes, takeNewPhone, write } from '../testing';

jest.mock('../../services', () =>
  jest.requireActual('@/testing/accountServices'),
);
jest.mock('../client', () => jest.requireActual('@/testing/accountServices'));

/** Deletes the account as another phone does, which ends the session here. */
const deleteElsewhere = async () => {
  await supabase.functions.invoke('delete-account', { body: {} });
  await services.auth.signOut();
  await new Promise((resolve) => {
    setTimeout(resolve, 5);
  });
};

describe('deleting an account', () => {
  beforeEach(async () => {
    clearBackend();
    standIn.set('free');
    await syncNow();
  });

  afterEach(async () => {
    standIn.set('free');
    await takeNewPhone();
  });

  afterAll(async () => {
    await supabase.auth.stopAutoRefresh();
  });

  it('leaves nothing on the server or the phone after deleting', async () => {
    expect.assertions(4);

    write('Gone soon');
    await enter('ann@example.com');

    await expect(deleteEverything(true)).resolves.toBe('done');
    expect(getNotes()).toStrictEqual([]);
    expect(get().owner).toBeUndefined();

    await enter('ann@example.com');

    expect(getNotes()).toStrictEqual([]);
  });

  it('gives the days on this phone to the same address after a deletion elsewhere', async () => {
    write('Mine');
    await enter('ann@example.com');

    const { owner } = get();

    await deleteElsewhere();
    await enter('Ann@example.com');

    expect(get().owner).not.toBe(owner);
    expect(getNotes()).toStrictEqual(['Mine']);
    expect(get().actions.countPutAway()).toBe(0);

    await expect(deleteEverything(true)).resolves.toBe('done');
    expect(getNotes()).toStrictEqual([]);
  });

  it('gives back what was put away, and never to another address', async () => {
    write('Mine');
    await enter('ann@example.com');
    await deleteElsewhere();
    await enter('bob@example.com');

    expect(getNotes()).toStrictEqual([]);
    expect(get().actions.countPutAway()).toBe(1);

    await enter('ann@example.com');

    expect(getNotes()).toStrictEqual(['Mine']);

    await expect(deleteEverything(true)).resolves.toBe('done');
    // Bob's stay.
    expect(get().actions.countPutAway()).toBe(1);
  });

  it('keeps everything when deleting fails', async () => {
    expect.assertions(2);

    write('Still here');
    await enter('ann@example.com');
    standIn.set('offline');

    await expect(deleteEverything(true)).rejects.toMatchObject({
      backup: 'kept',
    });
    expect(getNotes()).toStrictEqual(['Still here']);
  });

  it.each([
    { backup: 'gone', next: 'free', when: 'the server fails after it' },
    { backup: 'unknown', next: 'offline', when: 'the answer is lost' },
  ] as const)('says that the backup is $backup when $when', async (row) => {
    const { backup, next } = row;

    write('Still here');
    await enter('ann@example.com');
    jest.spyOn(services.auth, 'deleteAccount').mockImplementation(async () => {
      await supabase.functions.invoke('delete-account', { body: {} });
      standIn.set(next);

      throw new Error('500');
    });

    await expect(deleteEverything(true)).rejects.toMatchObject({ backup });
    expect(getNotes()).toStrictEqual(['Still here']);

    // Trying again finishes it.
    jest.restoreAllMocks();
    standIn.set('free');

    await expect(deleteEverything(true)).resolves.toBe('done');
    expect(getNotes()).toStrictEqual([]);
  });

  it('says so when copies of photos could not be deleted', async () => {
    write('Gone soon');
    jest.mocked(Image.clearDiskCache).mockResolvedValueOnce(false);

    await expect(deleteEverything(false)).resolves.toBe('failed');
    expect(getNotes()).toStrictEqual([]);
  });
});
