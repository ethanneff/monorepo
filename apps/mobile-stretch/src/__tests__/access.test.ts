import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { OfflineError, type Subscription } from '@shared/services';
import { now, setClockOffset } from '@shared/time';
import { act, renderHook } from '@testing-library/react-native';
import { getAccess, refreshAccess, useAccess } from '../access';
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
const capture = jest.spyOn(services.errors, 'capture');

const answer = async (subscription: Subscription) => {
  ask.mockResolvedValueOnce(subscription);
  await refreshAccess();
};

const goOffline = async () => {
  ask.mockRejectedValueOnce(new OfflineError());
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

  it.each([
    ['opens Oddquest+', { endsIn: 14, isActive: true }, false],
    ['says it came and was taken back', { endsIn: 1, isActive: false }, false],
    ['only knows an older plan', { endsIn: -1, isActive: false }, true],
  ])('has a payment waiting, and the store %s', async (_, plan, waits) => {
    const startedAt = now();
    const { endsIn, isActive } = plan;

    useStretch.getState().actions.rememberPayment({ startedAt });
    await answer(make({ endsAt: startedAt + endsIn * DAY, isActive }));

    expect(useStretch.getState().payment !== undefined).toBe(waits);
  });

  it('keeps Oddquest+ offline until it ends, and 3 days more', async () => {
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

  it('does not trust a saved yes after the clock goes back', async () => {
    const saved = make({ answeredAt: now() });

    await answer(saved);
    setClockOffset(14 * DAY);
    await goOffline();
    setClockOffset(5 * DAY);
    ask.mockResolvedValueOnce(saved);
    await goOffline();

    expect(ask).toHaveBeenLastCalledWith('premium', { skipSaved: true });
    expect(getAccess().isPlus).toBe(false);
  });

  it('forgives a clock that was far ahead once the server answers', async () => {
    const saved = make({ answeredAt: now() });

    await answer(saved);
    setClockOffset(400 * DAY);
    ask.mockResolvedValueOnce(saved);
    await goOffline();

    expect(getAccess().isPlus).toBe(false);

    setClockOffset(0);
    ask.mockResolvedValueOnce(saved);
    await answer(make({ answeredAt: now() + 1 }));

    expect(getAccess().isPlus).toBe(true);
  });

  it('reports what went wrong, unless it is only the connection', async () => {
    await goOffline();

    expect(capture).not.toHaveBeenCalled();

    const problem = new Error('bad key');
    ask.mockRejectedValueOnce(problem);
    await refreshAccess();

    expect(capture).toHaveBeenCalledWith(problem);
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

    phone.open().setState({
      access: { ...access, seenAt: 'soon' as unknown as number },
    });

    expect(phone.open().getState().access).toBeUndefined();
  });
});
