import { describe, expect, it } from '@jest/globals';
import { createServices } from '../createServices';
import { fakeProviders } from '../testing/fakeProviders';

const settle = async () => {
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
};

const slowIdentify = (calls: string[]) => {
  const releases: (() => void)[] = [];
  const identify = async ({ id }: { id: string }) => {
    calls.push(`begin:${id}`);
    await new Promise<void>((resolve) => {
      releases.push(resolve);
    });
    calls.push(`end:${id}`);
  };
  return { identify, releases };
};

describe('identity', () => {
  it('does not reset on a signed-out launch', async () => {
    expect.assertions(1);

    const { calls, config, setUser } = fakeProviders();
    createServices(config).start();

    setUser(null);
    await settle();

    expect(calls.filter((call) => call.endsWith('.reset'))).toStrictEqual([]);
  });

  it('identifies a user once across token refreshes', async () => {
    expect.assertions(1);

    const { calls, config, setUser } = fakeProviders();
    createServices(config).start();

    setUser({ id: '1' });
    setUser({ id: '1' });
    await settle();

    expect(
      calls.filter((call) => call.startsWith('analyticsA.identify')),
    ).toHaveLength(1);
  });

  it('tells push who signed in', async () => {
    expect.assertions(1);

    const { calls, config, setUser } = fakeProviders();
    createServices(config).start();

    setUser({ id: '1' });
    await settle();

    expect(calls).toContain('push.identify:1');
  });

  it('resets when a signed-in user signs out', async () => {
    expect.assertions(1);

    const { calls, config, setUser } = fakeProviders();
    createServices(config).start();

    setUser({ id: '1' });
    setUser(null);
    await settle();

    expect(calls.filter((call) => call.endsWith('.reset'))).toStrictEqual([
      'errorsA.reset',
      'errorsB.reset',
      'analyticsA.reset',
      'analyticsB.reset',
      'purchases.reset',
    ]);
  });

  it('resets before identifying a different user', async () => {
    expect.assertions(1);

    const { calls, config, setUser } = fakeProviders();
    createServices(config).start();

    setUser({ id: '1' });
    setUser({ id: '2' });
    await settle();

    expect(
      calls.filter((call) => /^analyticsA\.(?:identify|reset)/v.test(call)),
    ).toStrictEqual([
      'analyticsA.identify:1',
      'analyticsA.reset',
      'analyticsA.identify:2',
    ]);
  });

  it('finishes one identity change before starting the next', async () => {
    expect.assertions(2);

    const { calls, config, setUser } = fakeProviders();
    const { identify, releases } = slowIdentify(calls);
    config.purchases.identify = identify;
    createServices(config).start();

    setUser({ id: '1' });
    setUser({ id: '2' });
    await settle();

    expect(calls).not.toContain('begin:2');

    releases[0]?.();
    await settle();

    expect(calls.indexOf('end:1')).toBeLessThan(calls.indexOf('begin:2'));
  });

  it('waits for a pending identity change before checking access', async () => {
    expect.assertions(2);

    const { calls, config, setUser } = fakeProviders();
    const { identify, releases } = slowIdentify(calls);
    config.purchases.identify = identify;
    const services = createServices(config);
    services.start();

    setUser({ id: '1' });
    const access = services.purchases.hasAccess('premium');
    await settle();

    expect(calls).not.toContain('purchases.hasAccess:premium');

    releases[0]?.();

    await expect(access).resolves.toBe(true);
  });

  it('stops listening after stop', async () => {
    expect.assertions(1);

    const { calls, config, setUser } = fakeProviders();
    const stop = createServices(config).start();

    stop();
    setUser({ id: '1' });
    await settle();

    expect(
      calls.filter((call) => call.startsWith('analyticsA.identify')),
    ).toHaveLength(0);
  });
});
