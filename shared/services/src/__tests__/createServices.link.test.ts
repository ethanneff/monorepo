import { describe, expect, it } from '@jest/globals';
import { createServices } from '../createServices';
import { fakeProviders } from '../testing/fakeProviders';

const settle = async () => {
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
};

/** Analytics that names an anonymous person, and a store that is told. */
const linked = () => {
  const { calls, config, setUser } = fakeProviders();
  const state = { id: 'anonymous', isEnabled: true };
  const links: (null | string)[] = [];
  const [first, second] = config.analytics;

  config.analytics[1] = {
    ...second,
    getUserId: () => Promise.resolve(state.isEnabled ? state.id : undefined),
    identify: async ({ id }) => {
      await settle();
      state.id = id;
    },
    reset: () => {
      state.id = 'anonymous';
    },
    setEnabled: (isEnabled) => {
      state.isEnabled = isEnabled;
    },
  };
  const purchases = {
    ...config.purchases,
    setAnalyticsId: (id: null | string) => {
      links.push(id);
      return Promise.resolve();
    },
  };
  const services = createServices({
    ...config,
    analytics: [first, config.analytics[1]],
    purchases,
  });
  return { calls, links, purchases, services, setUser };
};

describe('link between purchases and analytics', () => {
  it('covers people without an account', async () => {
    expect.assertions(1);

    const { links, services } = linked();
    services.start();
    await settle();

    expect(links).toStrictEqual(['anonymous']);
  });

  it('follows someone who signs in and out', async () => {
    expect.assertions(2);

    const { links, services, setUser } = linked();
    services.start();
    setUser({ id: '1' });
    await settle();
    await settle();

    expect(links.at(-1)).toBe('1');

    setUser(null);
    await settle();

    expect(links.at(-1)).toBe('anonymous');
  });

  it('ends when statistics are turned off, and comes back', async () => {
    expect.assertions(2);

    const { links, services } = linked();
    services.start();
    services.analytics.setEnabled(false);
    await settle();

    expect(links.at(-1)).toBeNull();

    services.analytics.setEnabled(true);
    await settle();

    expect(links.at(-1)).toBe('anonymous');
  });

  it('waits for start, because the store is not ready before', async () => {
    expect.assertions(1);

    const { links, services } = linked();
    services.analytics.setEnabled(false);
    await settle();

    expect(links).toStrictEqual([]);
  });

  it('is not made while the store has the wrong person', async () => {
    expect.assertions(2);

    const { calls, links, purchases, services, setUser } = linked();
    purchases.identify = () => {
      throw new Error('Login failed');
    };
    services.start();
    await settle();
    links.length = 0;
    setUser({ id: '1' });
    await settle();
    await settle();

    expect(links).toStrictEqual([]);
    expect(
      calls.filter((call) => call === 'errorsA.capture:Login failed'),
    ).toHaveLength(1);
  });

  it('ends when the next person must not be linked to this one', async () => {
    expect.assertions(3);

    const { calls, links, services } = linked();
    services.start();
    await settle();
    services.analytics.forget();
    await settle();

    expect(links).toStrictEqual(['anonymous', null]);
    // One that has nothing to forget is only turned off.
    expect(calls).toContain('analyticsA.setEnabled:false');

    services.analytics.setEnabled(true);
    await settle();

    expect(links.at(-1)).toBe('anonymous');
  });
});
