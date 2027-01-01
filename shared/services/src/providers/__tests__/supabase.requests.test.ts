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

/** As the app's `fetch` gives it: at the headers, with the rest still to come. */
const answerWith = (text: () => Promise<string>, status = 200) =>
  Promise.resolve({
    headers: new Headers({ 'content-type': 'application/json' }),
    ok: status < 400,
    status,
    statusText: '',
    text,
  } as Response);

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
    const { send } = getSend(() =>
      answerWith(() => Promise.resolve('{"name":"Zoë"}'), 404),
    );

    const response = await send(URL);

    expect(response).toBeInstanceOf(Response);
    expect(response).toMatchObject({ ok: false, status: 404 });
    expect(response.headers.get('content-type')).toBe('application/json');
    await expect(response.json()).resolves.toStrictEqual({ name: 'Zoë' });
  });

  it('gives an answer without a body', async () => {
    const { send } = getSend(() => answerWith(() => Promise.resolve(''), 204));

    const response = await send(URL);

    expect(response.status).toBe(204);
    await expect(response.text()).resolves.toBe('');
  });

  it.each([
    { reply: () => new Promise<never>(noop), what: 'an answer' },
    {
      reply: () => answerWith(() => new Promise(noop)),
      what: 'the rest of the answer',
    },
  ])('ends after 30 seconds without $what, on the phone too', async (test) => {
    const { isEnded, send } = getSend(test.reply);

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
    { how: 'an answer', reply: () => answerWith(() => Promise.resolve('{}')) },
    { how: 'an error', reply: () => Promise.reject(new Error('No network')) },
  ])('leaves no timer behind after $how', async ({ reply }) => {
    const { send } = getSend(reply);

    await Promise.allSettled([send(URL)]);

    expect(jest.getTimerCount()).toBe(0);
  });
});
