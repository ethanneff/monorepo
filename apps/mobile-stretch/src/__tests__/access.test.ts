import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { type Subscription } from '@shared/services';
import { act, renderHook } from '@testing-library/react-native';
import { getAccess, refreshAccess, useAccess } from '../access';
import { now, setClockOffset } from '../clock';
import { services } from '../services';
import { useStretch } from '../store/store';
import { makePhone } from '../store/testing';

const DAY = 86_400_000;

const make = (overrides: Partial<Subscription> = {}): Subscription => ({
  endsAt: now() + 10 * DAY,
  isActive: true,
  isTrial: false,
  willRenew: true,
  ...overrides,
});

const ask = jest.spyOn(services.purchases, 'getSubscription');

const answer = async (subscription: Subscription) => {
  ask.mockResolvedValueOnce(subscription);
  await refreshAccess();
};

const goOffline = async () => {
  ask.mockRejectedValueOnce(new Error('offline'));
  await refreshAccess();
};

describe('access', () => {
  beforeEach(() => {
    useStretch.setState({ access: undefined });
  });

  afterEach(() => {
    setClockOffset(0);
  });

  it('is free until the store says otherwise', async () => {
    expect(getAccess()).toStrictEqual({
      isPlus: false,
      subscription: { isActive: false, isTrial: false, willRenew: false },
    });

    await answer(make());

    expect(ask).toHaveBeenCalledWith('premium');
    expect(getAccess().isPlus).toBe(true);
  });

  it('believes the store when it says the plan has ended', async () => {
    await answer(make());
    await answer(make({ isActive: false, willRenew: false }));

    expect(getAccess().isPlus).toBe(false);
  });

  it('keeps Stretch+ offline until it ends, and 3 days more', async () => {
    await answer(make());

    setClockOffset(9 * DAY);
    await goOffline();

    expect(getAccess().isPlus).toBe(true);

    setClockOffset(12.9 * DAY);
    await goOffline();

    expect(getAccess().isPlus).toBe(true);

    setClockOffset(13.1 * DAY);

    expect(getAccess().isPlus).toBe(false);

    await goOffline();

    expect(getAccess()).toMatchObject({
      isPlus: false,
      subscription: { isActive: false, isTrial: false, willRenew: false },
    });
  });

  it('stays free after that, even if the clock goes back', async () => {
    await answer(make());
    setClockOffset(14 * DAY);
    await goOffline();
    setClockOffset(0);

    expect(getAccess().isPlus).toBe(false);
  });

  it('comes back as soon as the store can answer', async () => {
    await answer(make());
    setClockOffset(14 * DAY);
    await goOffline();
    await answer(make());

    expect(getAccess().isPlus).toBe(true);
  });

  it('believes a fresh yes, however late the clock says it is', async () => {
    await answer(make({ endsAt: now() - 30 * DAY }));

    expect(getAccess().isPlus).toBe(true);
  });

  it('never ends lifetime access', async () => {
    await answer(make({ endsAt: undefined }));
    setClockOffset(4000 * DAY);
    await goOffline();

    expect(getAccess().isPlus).toBe(true);
  });

  it('ignores an old answer that arrives after a newer one', async () => {
    const waiting: { finish?: (subscription: Subscription) => void } = {};

    ask.mockReturnValueOnce(
      new Promise((resolve) => {
        waiting.finish = resolve;
      }),
    );

    const slow = refreshAccess();
    await answer(make());
    waiting.finish?.(make({ isActive: false }));
    await slow;

    expect(getAccess().isPlus).toBe(true);
  });

  it('updates a screen that is open', async () => {
    const { result } = await renderHook(() => useAccess());

    expect(result.current.isPlus).toBe(false);

    await act(async () => {
      await answer(make({ isTrial: true }));
    });

    expect(result.current).toMatchObject({
      isPlus: true,
      subscription: { isTrial: true },
    });
  });

  it('survives a restart, and a damaged answer is dropped', () => {
    const phone = makePhone();
    const access = { checkedAt: now(), subscription: make() };

    phone.open().setState({ access });

    expect(phone.open().getState().access).toStrictEqual(access);

    phone.open().setState({
      access: { ...access, checkedAt: 'soon' as unknown as number },
    });

    expect(phone.open().getState().access).toBeUndefined();
  });
});
