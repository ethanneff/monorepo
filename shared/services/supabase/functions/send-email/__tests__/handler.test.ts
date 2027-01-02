import { describe, expect, it, jest } from '@jest/globals';
import { handleSendEmail } from '../handler';

const setup = (status = 200, isAllowed = true) => {
  const send = jest.fn<(url: string, init: RequestInit) => Promise<Response>>(
    () =>
      Promise.resolve(new Response('{"message":"secret detail"}', { status })),
  );
  const handle = (body: unknown, user: { email?: string; id: string }) =>
    handleSendEmail({
      apiKey: 're_1',
      body,
      domain: 'apps.example.com',
      fetch: send,
      hasAccess: () => Promise.resolve(isAllowed),
      user,
    });
  return { handle, send };
};

const user = { email: 'a@b.c', id: '1' };

describe('handleSendEmail', () => {
  it('sends to the signed-in user and ignores any recipient in the body', async () => {
    expect.assertions(3);

    const { handle, send } = setup();

    const response = await handle(
      { app: 'stretch', template: 'welcome', to: 'other@x.com' },
      user,
    );
    const [url, request] = send.mock.lastCall ?? [];

    expect(response.status).toBe(200);
    expect(url).toBe('https://api.resend.com/emails');
    expect(JSON.parse(request?.body as string)).toMatchObject({
      from: 'Oddquest <oddquest@apps.example.com>',
      subject: 'Welcome to Oddquest',
      to: 'a@b.c',
    });
  });

  it('makes an address out of a name with spaces', async () => {
    expect.assertions(1);

    const { handle, send } = setup();

    await handle({ app: 'perfectday', template: 'welcome' }, user);

    expect(JSON.parse(send.mock.lastCall?.[1]?.body as string)).toMatchObject({
      from: 'Best Day Yet <bestdayyet@apps.example.com>',
    });
  });

  it('sends each template at most once a day per user and app', async () => {
    expect.assertions(1);

    const { handle, send } = setup();

    await handle({ app: 'stretch', template: 'welcome' }, user);

    expect(send.mock.lastCall?.[1]?.headers).toMatchObject({
      Authorization: 'Bearer re_1',
      'Idempotency-Key': 'stretch/welcome/1',
    });
  });

  it.each([
    null,
    'welcome',
    {},
    { app: 'stretch', template: 'nope' },
    { app: 'stretch', template: 'constructor' },
    { template: 'welcome' },
    { app: 'nope', template: 'welcome' },
  ])('rejects an unknown app or template: %j', async (body) => {
    expect.assertions(2);

    const { handle, send } = setup();

    const response = await handle(body, user);

    expect(response.status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  it('rejects a user without an email', async () => {
    expect.assertions(2);

    const { handle, send } = setup();

    const response = await handle(
      { app: 'stretch', template: 'welcome' },
      { id: '1' },
    );

    expect(response.status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  it('refuses someone without access to the app', async () => {
    expect.assertions(2);

    const { handle, send } = setup(200, false);

    const response = await handle(
      { app: 'stretch', template: 'welcome' },
      user,
    );

    expect(response.status).toBe(403);
    expect(send).not.toHaveBeenCalled();
  });

  it('returns 502 when resend fails, without leaking its response', async () => {
    expect.assertions(2);

    const { handle } = setup(422);

    const response = await handle(
      { app: 'stretch', template: 'welcome' },
      user,
    );

    expect(response.status).toBe(502);
    await expect(response.text()).resolves.not.toContain('secret detail');
  });
});
