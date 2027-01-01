import { describe, expect, it, jest } from '@jest/globals';
import { handleDeleteAccount } from '../handler';

type Setup = {
  deleteError?: unknown;
  leave?: { data: unknown; error: unknown };
};

const setup = ({
  deleteError = null,
  leave = { data: false, error: null },
}: Setup = {}) => {
  const deleteUser = jest.fn((_id: string) =>
    Promise.resolve({ error: deleteError }),
  );
  const leaveApp = jest.fn((_app: string) => Promise.resolve(leave));
  const forgetPerson = jest.fn((_app: string, _id: string) => undefined);
  const handle = (body: unknown, userId?: string) =>
    handleDeleteAccount({ body, deleteUser, forgetPerson, leaveApp, userId });
  return { deleteUser, forgetPerson, handle, leaveApp };
};

describe('handleDeleteAccount', () => {
  it('deletes the login when no other app uses it', async () => {
    expect.assertions(3);

    const { deleteUser, handle, leaveApp } = setup();

    const response = await handle({ app: 'stretch' }, '1');

    expect(response.status).toBe(200);
    expect(leaveApp.mock.calls).toStrictEqual([['stretch']]);
    expect(deleteUser.mock.calls).toStrictEqual([['1']]);
  });

  it('keeps the login while another app uses it', async () => {
    expect.assertions(2);

    const { deleteUser, handle } = setup({
      leave: { data: true, error: null },
    });

    const response = await handle({ app: 'stretch' }, '1');

    expect(response.status).toBe(200);
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it('rejects a request without a user', async () => {
    expect.assertions(2);

    const { handle, leaveApp } = setup();

    const response = await handle({ app: 'stretch' });

    expect(response.status).toBe(401);
    expect(leaveApp).not.toHaveBeenCalled();
  });

  it.each([null, {}, { app: 'nope' }])(
    'rejects an unknown app: %j',
    async (body) => {
      expect.assertions(2);

      const { handle, leaveApp } = setup();

      const response = await handle(body, '1');

      expect(response.status).toBe(400);
      expect(leaveApp).not.toHaveBeenCalled();
    },
  );

  it.each([
    { data: null, error: new Error('secret detail') },
    { data: null, error: null },
  ])('keeps the login when leaving the app fails: %j', async (leave) => {
    expect.assertions(3);

    const { deleteUser, handle } = setup({ leave });

    const response = await handle({ app: 'stretch' }, '1');

    expect(response.status).toBe(500);
    await expect(response.text()).resolves.not.toContain('secret detail');
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it('returns 500 when deletion fails, without leaking the reason', async () => {
    expect.assertions(2);

    const { handle } = setup({ deleteError: new Error('secret detail') });

    const response = await handle({ app: 'stretch' }, '1');

    expect(response.status).toBe(500);
    await expect(response.text()).resolves.not.toContain('secret detail');
  });

  it('counts a login that an earlier try deleted as deleted', async () => {
    expect.assertions(2);

    const { deleteUser, handle } = setup({
      deleteError: Object.assign(new Error('User not found'), {
        code: 'user_not_found',
        status: 404,
      }),
    });

    const response = await handle({ app: 'stretch' }, '1');

    expect(response.status).toBe(200);
    expect(deleteUser.mock.calls).toStrictEqual([['1']]);
  });

  it('has the vendors asked once the data here is gone', async () => {
    expect.assertions(3);

    const { forgetPerson, handle, leaveApp } = setup();

    await handle({ app: 'stretch' }, '1');

    expect(forgetPerson.mock.calls).toStrictEqual([['stretch', '1']]);
    expect(leaveApp.mock.invocationCallOrder[0]).toBeLessThan(
      forgetPerson.mock.invocationCallOrder[0],
    );

    const other = setup({ leave: { data: true, error: null } });
    await other.handle({ app: 'stretch' }, '1');

    expect(other.forgetPerson).toHaveBeenCalledTimes(1);
  });

  it('asks no vendor while the data here is still there', async () => {
    expect.assertions(1);

    const { forgetPerson, handle } = setup({
      leave: { data: null, error: new Error('down') },
    });

    await handle({ app: 'stretch' }, '1');

    expect(forgetPerson).not.toHaveBeenCalled();
  });
});
