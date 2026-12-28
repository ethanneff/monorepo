import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { supabase } from '@/testing/accountServices';
import { clearBackend } from '@/testing/backend';
import { standIn } from '@/testing/purchases';
import { deleteEverything } from '../account';
import { syncNow } from '../sync';
import { enter, get, getNotes, takeNewPhone, write } from '../testing';

jest.mock('../../services', () =>
  jest.requireActual('@/testing/accountServices'),
);
jest.mock('../client', () => jest.requireActual('@/testing/accountServices'));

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

  it('keeps everything when deleting fails', async () => {
    expect.assertions(2);

    write('Still here');
    await enter('ann@example.com');
    standIn.set('offline');

    await expect(deleteEverything(true)).rejects.toThrow('');
    expect(getNotes()).toStrictEqual(['Still here']);
  });
});
