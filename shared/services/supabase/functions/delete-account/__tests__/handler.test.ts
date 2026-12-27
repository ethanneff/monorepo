import { describe, expect, it, jest } from '@jest/globals';
import { handleDeleteAccount } from '../handler';

const setup = (error: unknown = null) =>
  jest.fn((_id: string) => Promise.resolve({ error }));

describe('handleDeleteAccount', () => {
  it('deletes only the signed-in user', async () => {
    expect.assertions(2);

    const deleteUser = setup();

    const response = await handleDeleteAccount({ deleteUser, userId: '1' });

    expect(response.status).toBe(200);
    expect(deleteUser.mock.calls).toStrictEqual([['1']]);
  });

  it('rejects a request without a user', async () => {
    expect.assertions(2);

    const deleteUser = setup();

    const response = await handleDeleteAccount({
      deleteUser,
      userId: undefined,
    });

    expect(response.status).toBe(401);
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it('returns 500 when deletion fails, without leaking the reason', async () => {
    expect.assertions(2);

    const deleteUser = setup(new Error('secret detail'));

    const response = await handleDeleteAccount({ deleteUser, userId: '1' });

    expect(response.status).toBe(500);
    await expect(response.text()).resolves.not.toContain('secret detail');
  });
});
