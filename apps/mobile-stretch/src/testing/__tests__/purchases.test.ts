import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { type PurchasesProvider } from '@shared/services';
import { fakeProviders } from '@shared/services/testing';
import { now } from '@shared/time';
import { forgetStore, moveClock, resetClock } from '../memory';
import { standIn, switchStores } from '../purchases';

describe('switchStores', () => {
  const { calls, config } = fakeProviders();
  const real: PurchasesProvider = config.purchases;

  beforeEach(() => {
    forgetStore();
    calls.length = 0;
  });

  it('uses the real store until a scenario sets the stand-in', async () => {
    const store = switchStores(real);

    await store.hasAccess('premium');

    expect(calls).toStrictEqual(['purchases.hasAccess:premium']);

    standIn.set('trial');

    await expect(store.getSubscription('premium')).resolves.toMatchObject({
      isTrial: true,
    });
    expect(calls).toHaveLength(1);
  });

  it('uses the stand-in when there is no real store', () => {
    expect(switchStores()).toBe(standIn);
  });

  it('never touches the real store when told to stand in', () => {
    process.env.EXPO_PUBLIC_STAND_IN_STORE = 'true';

    const store = switchStores(real);

    delete process.env.EXPO_PUBLIC_STAND_IN_STORE;

    expect(store).toBe(standIn);
  });

  it('hears about changes in either store, until it stops', () => {
    const listener = jest.fn();
    const stop = switchStores(real).onChange(listener);

    standIn.set('plus');
    stop();
    standIn.set('free');

    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('memory', () => {
  it('keeps the clock and the store through a restart', async () => {
    standIn.set('refunded');
    moveClock({ days: 3, hours: 0 });
    const moved = now();

    const restarted = { time: 0, trialDays: 14 as number | undefined };

    await jest.isolateModulesAsync(async () => {
      const purchases =
        jest.requireActual<typeof import('../purchases')>('../purchases');
      const clock =
        jest.requireActual<typeof import('@shared/time')>('@shared/time');
      const [year] = await purchases.standIn.getPackages();

      Object.assign(restarted, {
        time: clock.now(),
        trialDays: year.trialDays,
      });
    });
    resetClock();

    expect(Math.abs(restarted.time - moved)).toBeLessThan(1000);
    expect(restarted.trialDays).toBeUndefined();
  });
});
