import { describe, expect, it, jest } from '@jest/globals';
import { handleDemoSignIn } from '../handler';

const secrets = new Map([
  ['STRETCH_DEMO_CODE', '482913'],
  ['STRETCH_DEMO_EMAIL', 'demo@example.com'],
]);

const right = { app: 'stretch', code: '482913', email: 'demo@example.com' };

type MakeToken = Parameters<typeof handleDemoSignIn>[0]['makeToken'];

const setup = ({
  isAllowed = true,
  isDemo = true,
  isMade = true,
  known = secrets,
} = {}) => {
  const makeToken = jest.fn<MakeToken>(() =>
    Promise.resolve(isMade ? { isDemo, token: 'hashed' } : undefined),
  );
  const takeTry = jest.fn(() => Promise.resolve(isAllowed));
  const ask = (body: unknown) =>
    handleDemoSignIn({
      body,
      getSecret: (name) => known.get(name),
      makeToken,
      takeTry,
    });
  return { ask, makeToken, takeTry };
};

describe('handleDemoSignIn', () => {
  it('trades the fixed code for a sign-in that works once', async () => {
    expect.assertions(3);

    const { ask, makeToken } = setup();
    const response = await ask({ ...right, email: ' Demo@Example.com ' });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toStrictEqual({ token: 'hashed' });
    expect(makeToken.mock.calls).toStrictEqual([['demo@example.com']]);
  });

  it.each([
    ['another address', { ...right, email: 'someone@example.com' }],
    ['another app', { ...right, app: 'legacy' }],
    ['an unknown app', { ...right, app: 'nope' }],
    ['no address', { app: 'stretch', code: '482913' }],
    ['nothing', null],
  ])('refuses %s without using up a try', async (_name, body) => {
    expect.assertions(3);

    const { ask, makeToken, takeTry } = setup();
    const response = await ask(body);

    expect(response.status).toBe(403);
    expect(makeToken).not.toHaveBeenCalled();
    expect(takeTry).not.toHaveBeenCalled();
  });

  it.each(['482914', '48291', '4829133', ''])(
    'refuses the code "%s", and counts the try',
    async (code) => {
      expect.assertions(3);

      const { ask, makeToken, takeTry } = setup();
      const response = await ask({ ...right, code });

      expect(response.status).toBe(403);
      expect(makeToken).not.toHaveBeenCalled();
      expect(takeTry).toHaveBeenCalledTimes(1);
    },
  );

  it('refuses even the right code after too many tries', async () => {
    expect.assertions(2);

    const { ask, makeToken } = setup({ isAllowed: false });
    const response = await ask(right);

    expect(response.status).toBe(403);
    expect(makeToken).not.toHaveBeenCalled();
  });

  it.each([
    ['both secrets', new Map<string, string>()],
    ['the code', new Map([['STRETCH_DEMO_EMAIL', 'demo@example.com']])],
    ['the address', new Map([['STRETCH_DEMO_CODE', '482913']])],
    [
      'a long enough code',
      new Map([...secrets, ['STRETCH_DEMO_CODE', '4829']]),
    ],
  ])('is off without %s', async (_name, known) => {
    expect.assertions(2);

    const { ask, makeToken } = setup({ known });
    const response = await ask({
      ...right,
      code: known.get('STRETCH_DEMO_CODE') ?? '',
      email: known.get('STRETCH_DEMO_EMAIL') ?? '',
    });

    expect(response.status).toBe(403);
    expect(makeToken).not.toHaveBeenCalled();
  });

  it('never opens an account that is not marked as made up', async () => {
    expect.assertions(2);

    const { ask } = setup({ isDemo: false });
    const response = await ask(right);

    expect(response.status).toBe(403);
    await expect(response.text()).resolves.not.toContain('hashed');
  });

  it('refuses when the sign-in could not be made', async () => {
    expect.assertions(1);

    const { ask } = setup({ isMade: false });

    await expect(ask(right)).resolves.toHaveProperty('status', 403);
  });
});
