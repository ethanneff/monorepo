import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { createClient } from '@supabase/supabase-js';
import { createSupabase } from '../supabase';
import { fakeClient } from '../testing/fakeSupabase';

jest.mock('@supabase/supabase-js', () => ({ createClient: jest.fn() }));

const URL = 'https://a.supabase.co';
const noop = () => undefined;

/** What the client sends requests with, on a phone that answers like this. */
const getSend = (answer: typeof fetch) => {
  const ask = jest.spyOn(globalThis, 'fetch').mockImplementation(answer);
  jest.mocked(createClient).mockReturnValue(fakeClient().client as never);
  createSupabase({ key: 'sb_publishable_1', url: URL });
  const send = jest.mocked(createClient).mock.lastCall?.[2]?.global?.fetch;
  if (!send) throw new Error('The client has no fetch of its own');

  return {
    isEnded: () => ask.mock.lastCall?.[1]?.signal?.aborted,
    send,
  };
};

describe('a request to Supabase', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('gives its answer', async () => {
    const response = { status: 200 } as Response;
    const { send } = getSend(() => Promise.resolve(response));

    await expect(send(URL)).resolves.toBe(response);
  });

  it('ends after 30 seconds without an answer, on the phone too', async () => {
    const { isEnded, send } = getSend(() => new Promise(noop));

    const wait = async () => {
      await jest.advanceTimersByTimeAsync(29_000);

      expect(isEnded()).toBe(false);

      await jest.advanceTimersByTimeAsync(1000);
    };

    await Promise.all([expect(send(URL)).rejects.toThrow('timed out'), wait()]);

    expect(isEnded()).toBe(true);
  });

  it('still ends when its caller ends it', async () => {
    const caller = new AbortController();
    const { isEnded, send } = getSend(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new Error('Stopped'));
          });
        }),
    );

    const answer = send(URL, { signal: caller.signal });
    caller.abort();

    await expect(answer).rejects.toThrow('Stopped');
    expect(isEnded()).toBe(true);
  });

  it.each([
    { how: 'an answer', reply: () => Promise.resolve({} as Response) },
    { how: 'an error', reply: () => Promise.reject(new Error('No network')) },
  ])('leaves no timer behind after $how', async ({ reply }) => {
    const { send } = getSend(reply);

    await Promise.allSettled([send(URL)]);

    expect(jest.getTimerCount()).toBe(0);
  });
});
