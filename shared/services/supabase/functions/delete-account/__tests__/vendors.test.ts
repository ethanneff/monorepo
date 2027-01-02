/// <reference types="node" />
import { describe, expect, it, jest } from '@jest/globals';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { type Send } from '../request';
import { forgetPerson } from '../vendors';

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { format: 'pem', type: 'pkcs8' },
  publicKeyEncoding: { format: 'pem', type: 'spki' },
});

const secrets = new Map([
  ['DELETION_EMAIL', 'owner@example.com'],
  ['EMAIL_DOMAIN', 'example.com'],
  [
    'GOOGLE_DELETION_ACCOUNT',
    JSON.stringify({
      client_email: 'robot@example.com',
      private_key: privateKey,
    }),
  ],
  ['PERFECTDAY_REVENUECAT_SECRET', 'sk_2'],
  ['POSTHOG_DELETION_KEY', 'phx_1'],
  ['POSTHOG_PROJECT_ID', '42'],
  ['RESEND_API_KEY', 're_1'],
  ['STRETCH_ANALYTICS_PROPERTY', '77'],
  ['STRETCH_REVENUECAT_SECRET', 'sk_1'],
]);

type Answers = Record<string, () => Promise<Response>>;

const ok = () => Promise.resolve(Response.json({ access_token: 'token-1' }));

/** Answers by server, and `ok` for the rest. */
const setup = (answers: Answers = {}, known = secrets) => {
  const send = jest.fn<Send>((url) =>
    (Object.hasOwn(answers, new URL(url).host)
      ? answers[new URL(url).host]
      : ok)(),
  );
  const wait = jest.fn((_time: number) => Promise.resolve());
  const forget = (app = 'stretch') =>
    forgetPerson({
      app,
      getSecret: (name) => known.get(name),
      send,
      userId: 'user 1',
      wait,
    });
  const getCalls = (host: string) =>
    send.mock.calls.filter(([url]) => new URL(url).host === host);
  return { forget, getCalls, send, wait };
};

const getBody = ([, init]: Parameters<Send>) => String(init.body);

describe('forgetPerson', () => {
  it('asks PostHog for the person and their events', async () => {
    expect.assertions(3);

    const { forget, getCalls } = setup();
    await forget();
    const [call] = getCalls('us.posthog.com');

    expect(call[0]).toBe(
      'https://us.posthog.com/api/projects/42/persons/bulk_delete/',
    );
    expect(JSON.parse(getBody(call))).toStrictEqual({
      delete_events: true,
      distinct_ids: ['user 1'],
    });
    expect(call[1].headers).toMatchObject({ Authorization: 'Bearer phx_1' });
  });

  it('asks RevenueCat for the customer', async () => {
    expect.assertions(3);

    const { forget, getCalls } = setup();
    await forget();
    const [call] = getCalls('api.revenuecat.com');

    expect(call[0]).toBe('https://api.revenuecat.com/v1/subscribers/user%201');
    expect(call[1].method).toBe('DELETE');
    expect(call[1].headers).toMatchObject({ Authorization: 'Bearer sk_1' });
  });

  it('asks only the vendors an app uses, with that app’s key', async () => {
    expect.assertions(3);

    const { forget, getCalls, send } = setup();
    await forget('perfectday');

    expect(send).toHaveBeenCalledTimes(1);
    expect(getCalls('api.revenuecat.com')[0][1].headers).toMatchObject({
      Authorization: 'Bearer sk_2',
    });

    await forget('mindloop');

    expect(send).toHaveBeenCalledTimes(1);
  });

  it('asks Google with a token signed by the service account', async () => {
    expect.assertions(5);

    const { forget, getCalls } = setup();
    await forget();
    const [login] = getCalls('oauth2.googleapis.com');
    const assertion =
      new URLSearchParams(getBody(login)).get('assertion') ?? '';
    const [head, claims, signature] = assertion.split('.');

    expect(
      createVerify('RSA-SHA256')
        .update(`${head}.${claims}`)
        .verify(publicKey, signature, 'base64url'),
    ).toBe(true);
    expect(
      JSON.parse(Buffer.from(claims, 'base64url').toString()),
    ).toMatchObject({
      aud: 'https://oauth2.googleapis.com/token',
      iss: 'robot@example.com',
      scope: 'https://www.googleapis.com/auth/analytics.edit',
    });

    const [call] = getCalls('analyticsadmin.googleapis.com');

    expect(call[0]).toBe(
      'https://analyticsadmin.googleapis.com/v1alpha/properties/77:submitUserDeletion',
    );
    expect(JSON.parse(getBody(call))).toStrictEqual({ userId: 'user 1' });
    expect(call[1].headers).toMatchObject({ Authorization: 'Bearer token-1' });
  });

  it('waits first, until the phone has stopped using the ID', async () => {
    expect.assertions(1);

    const { forget, send, wait } = setup();
    await forget();

    expect(wait.mock.invocationCallOrder[0]).toBeLessThan(
      send.mock.invocationCallOrder[0],
    );
  });

  it('is done when RevenueCat never knew the person', async () => {
    expect.assertions(2);

    const { forget, getCalls } = setup({
      'api.revenuecat.com': () =>
        Promise.resolve(new Response('', { status: 404 })),
    });
    await forget();

    expect(getCalls('api.revenuecat.com')).toHaveLength(1);
    expect(getCalls('api.resend.com')).toHaveLength(0);
  });

  it('tries again before it gives up', async () => {
    expect.assertions(2);

    const answers = [500, 200];
    const { forget, getCalls } = setup({
      'us.posthog.com': () =>
        Promise.resolve(new Response('', { status: answers.shift() })),
    });
    await forget();

    expect(getCalls('us.posthog.com')).toHaveLength(2);
    expect(getCalls('api.resend.com')).toHaveLength(0);
  });

  it('asks the others, and tells the owner, when one keeps failing', async () => {
    expect.assertions(5);

    const report = jest.spyOn(console, 'error').mockReturnValue();
    const { forget, getCalls } = setup({
      'us.posthog.com': () => Promise.reject(new Error('secret phx_1')),
    });
    await forget();

    expect(getCalls('us.posthog.com')).toHaveLength(3);
    expect(getCalls('api.revenuecat.com')).toHaveLength(1);

    const [mail] = getCalls('api.resend.com');

    expect(JSON.parse(getBody(mail))).toStrictEqual({
      from: 'Oddquest <stretch@example.com>',
      subject: 'Delete someone by hand in PostHog',
      text: 'Someone deleted their Oddquest account, but PostHog did not confirm it. Delete user 1 there within 30 days.',
      to: 'owner@example.com',
    });
    expect(report).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(report.mock.calls)).not.toContain('phx_1');
  });

  it('counts a vendor without its secrets as failed', async () => {
    expect.assertions(2);

    jest.spyOn(console, 'error').mockReturnValue();
    const { forget, getCalls } = setup(
      {},
      new Map([...secrets].filter(([name]) => !name.startsWith('STRETCH_'))),
    );
    await forget();
    const [mail] = getCalls('api.resend.com');

    expect(getBody(mail)).toContain('in Google Analytics, RevenueCat"');
    expect(getCalls('us.posthog.com')).toHaveLength(1);
  });

  it('never fails, also when the email does', async () => {
    expect.assertions(2);

    const report = jest.spyOn(console, 'error').mockReturnValue();
    const { forget } = setup({}, new Map());

    await expect(forget()).resolves.toBeUndefined();
    expect(report).toHaveBeenCalledTimes(2);
  });

  it.each(['legacy', 'mindloop'])(
    'asks nobody for %s, which has not chosen it',
    async (app) => {
      expect.assertions(1);

      const { forget, send } = setup();
      await forget(app);

      expect(send).not.toHaveBeenCalled();
    },
  );
});
