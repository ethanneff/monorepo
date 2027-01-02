import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { now, setClockOffset } from '@shared/time';
import { standInStore } from '../standInStore';
import { type StandIn } from '../types';

const DAY = 86_400_000;

const read = (store: ReturnType<typeof standInStore>) =>
  store.getSubscription('premium');

const getDaysLeft = (endsAt = 0) => Math.round((endsAt - now()) / DAY);

describe('standInStore', () => {
  afterEach(() => {
    setClockOffset(0);
  });

  it('sells a year with a trial, and a month without one', async () => {
    await expect(standInStore().getPackages()).resolves.toStrictEqual([
      {
        amount: 39.99,
        currency: 'USD',
        id: '$rc_annual',
        period: 'year',
        price: '$39.99',
        title: 'Oddquest+ yearly',
        trialDays: 14,
      },
      {
        amount: 9.99,
        currency: 'USD',
        id: '$rc_monthly',
        period: 'month',
        price: '$9.99',
        title: 'Oddquest+ monthly',
      },
    ]);
  });

  it.each<StandIn>(['trialUsed', 'expired', 'refunded', 'plus'])(
    'offers no trial when %s',
    async (state) => {
      const store = standInStore();

      store.set(state);

      const packages = await store.getPackages();

      expect(packages.map(({ trialDays }) => trialDays)).toStrictEqual([
        undefined,
        undefined,
      ]);
    },
  );

  it.each([
    ['trial', { isActive: true, isTrial: true, willRenew: true }, 14],
    ['plus', { isActive: true, isTrial: false, willRenew: true }, 365],
    ['cancelled', { isActive: true, isTrial: false, willRenew: false }, 5],
    ['expired', { isActive: false, isTrial: false, willRenew: false }, -1],
    ['refunded', { isActive: false, isRefunded: true, willRenew: false }, 0],
    ['grace', { isActive: true, paymentFailed: true, willRenew: false }, -1],
    ['hold', { isActive: false, paymentFailed: true, willRenew: false }, -1],
  ] as const)('describes %s', async (state, expected, days) => {
    const store = standInStore();

    store.set(state);

    const subscription = await read(store);

    expect(subscription).toMatchObject(expected);
    // A year can have a leap day.
    expect(Math.abs(getDaysLeft(subscription.endsAt) - days)).toBeLessThan(2);
  });

  it.each(['free', 'trialUsed', 'failing'] as const)(
    'has no subscription when %s',
    async (state) => {
      const store = standInStore();

      store.set(state);

      await expect(read(store)).resolves.toStrictEqual({
        isActive: false,
        isTrial: false,
        willRenew: false,
      });
    },
  );

  it('goes on once a failed card is changed', async () => {
    const store = standInStore();

    store.set('hold');
    await store.manage('payment');

    await expect(read(store)).resolves.toMatchObject({
      isActive: true,
      willRenew: true,
    });
  });

  it('stops trying a failed card after 60 days', async () => {
    const store = standInStore();

    store.set('grace');
    setClockOffset(61 * DAY);

    const subscription = await read(store);

    expect(subscription.isActive).toBe(false);
    expect(subscription).not.toHaveProperty('paymentFailed');
  });

  it('answers nothing offline', async () => {
    const store = standInStore();

    store.set('offline');

    await expect(read(store)).rejects.toThrow('offline');
    await expect(store.getPackages()).rejects.toThrow('offline');
    await expect(store.purchase('$rc_annual')).rejects.toThrow('offline');
    await expect(store.restore()).rejects.toThrow('offline');
  });

  it('shows prices but fails to sell when failing', async () => {
    const store = standInStore();

    store.set('failing');

    await expect(store.getPackages()).resolves.toHaveLength(2);
    await expect(store.purchase('$rc_annual')).rejects.toThrow('failed');
    await expect(store.restore()).rejects.toThrow('failed');
  });

  it('waits for an approval when pending', async () => {
    const store = standInStore();

    store.set('pending');

    await expect(store.purchase('$rc_annual')).resolves.toBe('pending');
    await expect(read(store)).resolves.toMatchObject({ isActive: false });
  });

  it('starts the trial with a year, and tells listeners', async () => {
    const store = standInStore();
    const listener = jest.fn();
    const stop = store.onChange(listener);

    await expect(store.purchase('$rc_annual')).resolves.toBe('purchased');
    await expect(read(store)).resolves.toMatchObject({
      isTrial: true,
      packageId: '$rc_annual',
    });
    expect(listener).toHaveBeenCalledTimes(1);

    stop();
    store.set('free');

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('charges at once for a month, or a year without a trial', async () => {
    const month = standInStore();
    const year = standInStore();

    year.set('trialUsed');
    await month.purchase('$rc_monthly');
    await year.purchase('$rc_annual');

    await expect(read(month)).resolves.toMatchObject({
      isTrial: false,
      packageId: '$rc_monthly',
    });
    await expect(read(year)).resolves.toMatchObject({
      isTrial: false,
      packageId: '$rc_annual',
    });
  });

  it('changes nothing when the person closes the payment sheet', async () => {
    const store = standInStore({ ask: () => Promise.resolve(false) });

    await expect(store.purchase('$rc_annual')).resolves.toBe('cancelled');
    await expect(store.hasAccess('premium')).resolves.toBe(false);
  });

  it('turns a trial into a paid year when the clock passes its end', async () => {
    const store = standInStore();

    store.set('trial');
    setClockOffset(15 * DAY);

    const subscription = await read(store);

    expect(subscription).toMatchObject({ isActive: true, isTrial: false });
    expect(getDaysLeft(subscription.endsAt)).toBeGreaterThan(300);
  });

  it('keeps a cancelled trial until its end, then lapses', async () => {
    const store = standInStore();

    store.set('trial');
    await store.manage();

    await expect(read(store)).resolves.toMatchObject({
      isActive: true,
      isTrial: true,
      willRenew: false,
    });

    setClockOffset(15 * DAY);

    await expect(read(store)).resolves.toMatchObject({
      isActive: false,
      isTrial: false,
    });
  });

  it('finds a plan bought on another phone only after restoring', async () => {
    const store = standInStore();

    store.set('trialUsed');

    await expect(store.hasAccess('premium')).resolves.toBe(false);

    await store.restore();

    await expect(store.hasAccess('premium')).resolves.toBe(true);
  });

  it('finds nothing to restore for someone who never paid', async () => {
    const store = standInStore();

    await store.restore();

    await expect(store.hasAccess('premium')).resolves.toBe(false);
  });
});
