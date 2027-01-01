import { describe, expect, it } from '@jest/globals';
import { type Subscription } from '@shared/services';
import { type StretchState } from '@/store/types';
import { getLapse } from '../getLapse';

const now = new Date(2026, 11, 28, 9).getTime();
const day = 24 * 60 * 60 * 1000;

const make = ({
  checkedAt = now,
  ...subscription
}: Partial<Subscription> & {
  checkedAt?: number;
} = {}): StretchState['access'] => ({
  checkedAt,
  subscription: {
    isActive: false,
    isTrial: false,
    willRenew: false,
    ...subscription,
  },
});

describe('getLapse', () => {
  it('is nothing for someone who never had Oddquest+', () => {
    expect(getLapse(undefined, now)).toBeUndefined();
    expect(getLapse(make(), now)).toBeUndefined();
  });

  it('is nothing while Oddquest+ is on', () => {
    expect(
      getLapse(make({ endsAt: now + day, isActive: true }), now),
    ).toBeUndefined();
  });

  it('names the day a plan ended', () => {
    expect(getLapse(make({ endsAt: now - day }), now)).toStrictEqual({
      endedOn: '2026-12-27',
      kind: 'plan',
    });
  });

  it('names no day while the paid time would have gone on', () => {
    expect(getLapse(make({ endsAt: now + day }), now)).toStrictEqual({
      kind: 'plan',
    });
  });

  it('tells a trial, a refund, and a failed payment apart', () => {
    const endsAt = now - day;

    expect(getLapse(make({ endsAt, isTrial: true }), now)).toStrictEqual({
      kind: 'trial',
    });
    expect(
      getLapse(make({ endsAt: now + day, isRefunded: true }), now),
    ).toStrictEqual({ kind: 'refund' });
    expect(
      getLapse(make({ endsAt, isTrial: true, paymentFailed: true }), now),
    ).toStrictEqual({ kind: 'payment', wasTrial: true });
  });

  it('is nothing while the store leaves Oddquest+ on after a failed payment', () => {
    expect(
      getLapse(
        make({ endsAt: now - day, isActive: true, paymentFailed: true }),
        now,
      ),
    ).toBeUndefined();
  });

  it('is nothing until the store has answered after the end', () => {
    expect(
      getLapse(make({ checkedAt: now - 2 * day, endsAt: now - day }), now),
    ).toBeUndefined();
  });
});
