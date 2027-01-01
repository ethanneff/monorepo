import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { supabaseAuth } from '../supabase';
import { fakeClient, verify } from '../testing/fakeSupabase';

jest.mock('@supabase/supabase-js', () => ({
  isAuthRetryableFetchError: () => false,
}));

const refusal = Object.assign(new Error('Token has expired or is invalid'), {
  code: 'otp_expired',
});

const refused = { data: { user: null }, error: refusal };

const setup = () => {
  const fake = fakeClient();
  const { verifyCode } = supabaseAuth(fake.client, 'stretch');
  return { ...fake, signIn: () => verifyCode('demo@b.c', '482913') };
};

describe('supabaseAuth with the code of a demo account', () => {
  let fake = setup();

  beforeEach(() => {
    fake = setup();
    fake.auth.verifyOtp.mockResolvedValueOnce(refused);
  });

  it('signs in with what the server gives for the fixed code', async () => {
    expect.assertions(3);

    fake.functions.invoke.mockResolvedValue({
      data: { token: 'hashed' },
      error: null,
    } as never);
    fake.auth.verifyOtp.mockImplementation(verify);

    await expect(fake.signIn()).resolves.toHaveProperty('id', '1');
    expect(fake.functions.invoke).toHaveBeenCalledWith('demo-sign-in', {
      body: { app: 'stretch', code: '482913', email: 'demo@b.c' },
    });
    expect(fake.auth.verifyOtp).toHaveBeenLastCalledWith({
      token_hash: 'hashed',
      type: 'email',
    });
  });

  it('says that the code is wrong when it is for everyone else', async () => {
    expect.assertions(2);

    fake.functions.invoke.mockResolvedValue({
      data: null,
      error: new Error('Edge Function returned a non-2xx status code'),
    } as never);

    await expect(fake.signIn()).rejects.toBe(refusal);
    expect(fake.auth.verifyOtp).toHaveBeenCalledTimes(1);
  });

  it('does not ask about other failures', async () => {
    expect.assertions(2);

    const failure = Object.assign(new Error('Too many'), { status: 429 });
    fake.auth.verifyOtp.mockReset();
    fake.auth.verifyOtp.mockResolvedValue({
      data: { user: null },
      error: failure,
    });

    await expect(fake.signIn()).rejects.toBe(failure);
    expect(fake.functions.invoke).not.toHaveBeenCalled();
  });
});
