import { describe, expect, it, jest } from '@jest/globals';
import { createPushTokens } from '../pushTokens';

const setup = (error: Error | null = null) => {
  const rpc = jest.fn<
    (name: string, input: object) => Promise<{ error: Error | null }>
  >(() => Promise.resolve({ error }));
  return { rpc, tokens: createPushTokens({ rpc }) };
};

describe('pushTokens', () => {
  it('saves and removes a token through the database functions', async () => {
    expect.assertions(1);

    const { rpc, tokens } = setup();

    await tokens.saveToken('token-1');
    await tokens.removeToken('token-1');

    expect(rpc.mock.calls).toStrictEqual([
      ['save_push_token', { new_token: 'token-1' }],
      ['remove_push_token', { old_token: 'token-1' }],
    ]);
  });

  it('throws when the database refuses', async () => {
    expect.assertions(1);

    const failure = new Error('not signed in');
    const { tokens } = setup(failure);

    await expect(tokens.saveToken('token-1')).rejects.toBe(failure);
  });
});
