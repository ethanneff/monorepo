import { describe, expect, it, jest } from '@jest/globals';
import { AccessDeniedError } from '../../errors';
import { supabaseAuth } from '../supabase';
import { fakeClient, settle, verify } from '../testing/fakeSupabase';

jest.mock('@supabase/supabase-js', () => ({
  isAuthRetryableFetchError: (error: Error) => error.message === 'offline',
}));

describe('supabaseAuth access to one app', () => {
  const session = { user: { email: 'a@b.c', id: '1' } };
  const user = { email: 'a@b.c', id: '1' };

  it('reports a new sign-in only after the app lets them in', async () => {
    expect.assertions(4);

    const { auth, client, emit, rpc } = fakeClient();
    const provider = supabaseAuth(client, 'stretch');
    const listener = jest.fn();
    provider.onChange(listener);
    auth.verifyOtp.mockImplementation(() => {
      emit(session);
      return verify();
    });
    rpc.mockImplementation(async () => {
      await settle();

      expect(listener).not.toHaveBeenCalled();

      return { data: true, error: null };
    });

    await expect(provider.verifyCode('a@b.c', '1')).resolves.toStrictEqual(
      user,
    );

    expect(rpc).toHaveBeenCalledWith('join_app', { app_id: 'stretch' });
    expect(listener.mock.calls).toStrictEqual([[user]]);
  });

  it('signs out someone whose access was revoked', async () => {
    expect.assertions(3);

    const { auth, client, rpc } = fakeClient();
    const provider = supabaseAuth(client, 'stretch');
    const listener = jest.fn();
    provider.onChange(listener);
    rpc.mockResolvedValue({ data: false, error: null });

    await expect(provider.verifyCode('a@b.c', '1')).rejects.toBeInstanceOf(
      AccessDeniedError,
    );
    expect(auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(listener).not.toHaveBeenCalled();
  });

  it('signs out when access could not be granted', async () => {
    expect.assertions(2);

    const { auth, client, rpc } = fakeClient();
    rpc.mockResolvedValue({ data: null, error: { message: 'no network' } });

    await expect(
      supabaseAuth(client, 'stretch').verifyCode('a@b.c', '1'),
    ).rejects.toThrow('no network');
    expect(auth.signOut).toHaveBeenCalledTimes(1);
  });

  it.each([
    { answer: { data: true, error: null }, signOuts: 0, when: 'allowed' },
    { answer: { data: false, error: null }, signOuts: 1, when: 'revoked' },
    {
      answer: { data: null, error: { message: 'no network' } },
      signOuts: 0,
      when: 'offline',
    },
  ])(
    'checks a saved session at launch: $when',
    async ({ answer: result, signOuts }) => {
      expect.assertions(2);

      const { auth, client, emit, rpc } = fakeClient();
      rpc.mockResolvedValue(result);
      supabaseAuth(client, 'stretch').onChange(jest.fn());

      emit(session, 'INITIAL_SESSION');
      await settle();

      expect(rpc).toHaveBeenCalledWith('has_app_access', {
        app_id: 'stretch',
      });
      expect(auth.signOut).toHaveBeenCalledTimes(signOuts);
    },
  );
});
