import { describe, expect, it, jest } from '@jest/globals';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import {
  createSupabase,
  supabaseAuth,
  supabaseEmail,
  supabasePushTokens,
} from '../supabase';
import { fakeClient, settle } from '../testing/fakeSupabase';

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(),
  isAuthRetryableFetchError: (error: Error) => error.message === 'offline',
}));

const failure = new Error('supabase said no');

describe('supabase client', () => {
  it('keeps the session on the phone and refreshes only in the foreground', () => {
    expect.assertions(4);

    const { auth, client } = fakeClient();
    jest.mocked(createClient).mockReturnValue(client as never);
    const listen = jest.spyOn(AppState, 'addEventListener');

    createSupabase({
      headers: { 'x-app-version': '1.0.0' },
      key: 'sb_publishable_1',
      url: 'https://a.supabase.co',
    });
    const handleChange = listen.mock.lastCall?.[1];

    expect(createClient).toHaveBeenCalledWith(
      'https://a.supabase.co',
      'sb_publishable_1',
      {
        auth: expect.objectContaining({
          autoRefreshToken: true,
          detectSessionInUrl: false,
          persistSession: true,
          storageKey: 'session',
        }) as object,
        global: {
          fetch: expect.any(Function) as object,
          headers: { 'x-app-version': '1.0.0' },
        },
      },
    );
    expect(auth.startAutoRefresh).not.toHaveBeenCalled();

    handleChange?.('active');

    expect(auth.startAutoRefresh).toHaveBeenCalledTimes(1);

    handleChange?.('background');

    expect(auth.stopAutoRefresh).toHaveBeenCalledTimes(1);
  });
});

describe('supabaseAuth', () => {
  it('sends a code', async () => {
    expect.assertions(1);

    const { auth, client } = fakeClient();

    await supabaseAuth(client, 'stretch').sendCode('a@b.c');

    expect(auth.signInWithOtp).toHaveBeenCalledWith({ email: 'a@b.c' });
  });

  it('verifies an email code', async () => {
    expect.assertions(2);

    const { auth, client } = fakeClient();

    await expect(
      supabaseAuth(client, 'stretch').verifyCode('a@b.c', '123456'),
    ).resolves.toStrictEqual({ email: 'a@b.c', id: '1' });
    expect(auth.verifyOtp).toHaveBeenCalledWith({
      email: 'a@b.c',
      token: '123456',
      type: 'email',
    });
  });

  it('throws when supabase returns an error', async () => {
    expect.assertions(3);

    const { auth, client } = fakeClient();
    const provider = supabaseAuth(client, 'stretch');
    auth.signInWithOtp.mockResolvedValue({ error: failure });
    auth.verifyOtp.mockResolvedValue({ data: { user: null }, error: failure });
    auth.signOut.mockResolvedValue({ error: failure });

    await expect(provider.sendCode('a@b.c')).rejects.toBe(failure);
    await expect(provider.verifyCode('a@b.c', '1')).rejects.toBe(failure);
    await expect(provider.signOut()).rejects.toBe(failure);
  });

  it('reports the user and null on auth changes', async () => {
    expect.assertions(3);

    const { client, emit, unsubscribe } = fakeClient();
    const listener = jest.fn();
    const stop = supabaseAuth(client, 'stretch').onChange(listener);

    emit({ user: { email: 'a@b.c', id: '1', role: 'x' } });
    emit(null, 'SIGNED_OUT');

    // Supabase can deadlock when a listener runs inside its own callback.
    expect(listener).not.toHaveBeenCalled();

    await settle();

    expect(listener.mock.calls).toStrictEqual([
      [{ email: 'a@b.c', id: '1' }],
      [null],
    ]);

    stop();

    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('keeps someone signed in when the app starts offline', async () => {
    expect.assertions(1);

    const { client, emit } = fakeClient();
    const listener = jest.fn();
    const storage = createMMKV({ id: 'supabase-auth' });
    storage.set(
      'session',
      JSON.stringify({ user: { email: 'a@b.c', id: '1' } }),
    );
    supabaseAuth(client, 'stretch').onChange(listener);

    emit(null, 'INITIAL_SESSION');
    await settle();
    storage.remove('session');

    expect(listener.mock.calls).toStrictEqual([[{ email: 'a@b.c', id: '1' }]]);
  });

  it('signs out without a network', async () => {
    expect.assertions(1);

    const { auth, client } = fakeClient();
    auth.signOut.mockResolvedValue({ error: new Error('offline') });

    await expect(
      supabaseAuth(client, 'stretch').signOut(),
    ).resolves.toBeUndefined();
  });

  it('signs out this phone only', async () => {
    expect.assertions(1);

    const { auth, client } = fakeClient();

    await supabaseAuth(client, 'stretch').signOut();

    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('clears the local session after deletion', async () => {
    expect.assertions(2);

    const { auth, client, functions } = fakeClient();

    await supabaseAuth(client, 'stretch').deleteAccount();

    expect(functions.invoke).toHaveBeenCalledWith('delete-account', {
      body: { app: 'stretch' },
    });
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('stays signed in when deletion fails', async () => {
    expect.assertions(2);

    const { auth, client, functions } = fakeClient();
    functions.invoke.mockResolvedValue({ error: failure });

    await expect(supabaseAuth(client, 'stretch').deleteAccount()).rejects.toBe(
      failure,
    );
    expect(auth.signOut).not.toHaveBeenCalled();
  });
});

describe('supabaseEmail', () => {
  it('sends only the app and template names', async () => {
    expect.assertions(1);

    const { client, functions } = fakeClient();

    await supabaseEmail(client, 'stretch').send('welcome');

    expect(functions.invoke).toHaveBeenCalledWith('send-email', {
      body: { app: 'stretch', template: 'welcome' },
    });
  });

  it('throws when sending fails', async () => {
    expect.assertions(1);

    const { client, functions } = fakeClient();
    functions.invoke.mockResolvedValue({ error: failure });

    await expect(supabaseEmail(client, 'stretch').send('welcome')).rejects.toBe(
      failure,
    );
  });
});

describe('supabasePushTokens', () => {
  it('saves and removes a token through the database functions', async () => {
    expect.assertions(1);

    const { client, rpc } = fakeClient();
    const tokens = supabasePushTokens(client, 'stretch');

    await tokens.saveToken('token-1');
    await tokens.removeToken('token-1');

    expect(rpc.mock.calls).toStrictEqual([
      ['save_push_token', { app_id: 'stretch', new_token: 'token-1' }],
      ['remove_push_token', { old_token: 'token-1' }],
    ]);
  });

  it('throws when the database refuses', async () => {
    expect.assertions(1);

    const { client, rpc } = fakeClient();
    rpc.mockResolvedValue({
      data: null,
      error: { code: '42501', message: 'denied' },
    });

    await expect(
      supabasePushTokens(client, 'stretch').saveToken('token-1'),
    ).rejects.toThrow('denied');
  });
});
