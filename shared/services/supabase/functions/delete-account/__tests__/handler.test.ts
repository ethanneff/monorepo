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
  const handle = (body: unknown, userId?: string) =>
    handleDeleteAccount({ body, deleteUser, leaveApp, userId });
  return { deleteUser, handle, leaveApp };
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
});
