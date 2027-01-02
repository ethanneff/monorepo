import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { setClockOffset } from '@shared/time';
import { AccountError } from '@/data/remote';
import {
  forgetUpdate,
  isTooOld,
  putOffUpdate,
  readUpdate,
  refreshUpdate,
  useUpdate,
} from '../update';

type Answer = {
  data: unknown;
  error: null | { code?: string };
  status: number;
};

const mockAsk = jest.fn<(name: string, input: unknown) => Promise<Answer>>();

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0' }));
jest.mock('../../data/client', () => ({
  supabase: {
    rpc: (name: string, input: unknown) => ({
      retry: async () => mockAsk(name, input),
    }),
  },
}));

const phone = jest.requireMock<{ nativeApplicationVersion: string }>(
  'expo-application',
);
const HOUR = 60 * 60 * 1000;
const STORE = 'https://apps.apple.com/us/app/id1';

const answer = (status?: string) => {
  mockAsk.mockResolvedValueOnce({
    data: status ? { latest: '1.1.0', status, store_url: STORE } : null,
    error: null,
    status: 200,
  });
};

const fail = (status: number) => {
  mockAsk.mockResolvedValueOnce({ data: null, error: { code: 'x' }, status });
};

describe('asking whether this version may open', () => {
  beforeEach(() => {
    mockAsk.mockReset();
    phone.nativeApplicationVersion = '1.0.0';
    setClockOffset(0);
    forgetUpdate();
  });

  afterEach(() => {
    setClockOffset(0);
  });

  it('sends the version and the phone, and nothing else', async () => {
    answer();
    await refreshUpdate();

    expect(mockAsk).toHaveBeenCalledWith('get_app_update', {
      app_id: 'stretch',
      platform_name: 'ios',
      version: '1.0.0',
    });
    expect(useUpdate.getState().update).toBeUndefined();
  });

  it('asks once an hour at most', async () => {
    answer('optional');
    answer();
    await refreshUpdate();
    await refreshUpdate();

    expect(mockAsk).toHaveBeenCalledTimes(1);

    setClockOffset(HOUR + 1000);
    await refreshUpdate();

    expect(useUpdate.getState().update).toBeUndefined();
  });

  it('asks someone who is locked out each time, so a mistake ends at once', async () => {
    answer('required');
    answer();
    await refreshUpdate();

    expect(isTooOld()).toBe(true);

    await refreshUpdate();

    expect(isTooOld()).toBe(false);
  });

  it('locks nobody out when the server doesn’t answer', async () => {
    fail(0);
    await refreshUpdate();

    expect(isTooOld()).toBe(false);

    fail(500);

    await expect(refreshUpdate()).rejects.toThrow(AccountError);
    expect(isTooOld()).toBe(false);
  });

  it('asks again after it got no answer', async () => {
    fail(0);
    answer('optional');
    await refreshUpdate();
    await refreshUpdate();

    expect(useUpdate.getState().update?.status).toBe('optional');
  });

  it('lets nobody past a required update by going offline', async () => {
    answer('required');
    await refreshUpdate();
    fail(0);
    await refreshUpdate();

    expect(isTooOld()).toBe(true);
    // What the next start reads before it asks.
    expect(readUpdate().update?.status).toBe('required');
  });

  it('opens at once after the update, also offline', async () => {
    answer('required');
    await refreshUpdate();
    phone.nativeApplicationVersion = '1.1.0';

    expect(readUpdate()).toStrictEqual({});
  });

  it('does nothing with an answer it doesn’t know', async () => {
    answer('someday');
    await refreshUpdate();

    expect(useUpdate.getState().update).toBeUndefined();
  });

  it('remembers which version someone put off', async () => {
    answer('optional');
    await refreshUpdate();
    putOffUpdate();

    expect(readUpdate().putOff).toBe('1.1.0');
  });
});
