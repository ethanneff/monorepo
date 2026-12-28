import { describe, expect, it } from '@jest/globals';
import { type StretchState } from '@/store/types';
import { getLapse } from '../getLapse';

const now = new Date(2026, 11, 28, 9).getTime();
const day = 24 * 60 * 60 * 1000;

const make = ({
  checkedAt = now,
  endsAt,
  isActive = false,
}: {
  checkedAt?: number;
  endsAt?: number;
  isActive?: boolean;
} = {}): StretchState['access'] => ({
  checkedAt,
  subscription: { endsAt, isActive, isTrial: false, willRenew: false },
});

describe('getLapse', () => {
  it('is nothing for someone who never had Stretch+', () => {
    expect(getLapse(undefined, now)).toBeUndefined();
    expect(getLapse(make(), now)).toBeUndefined();
  });

  it('is nothing while Stretch+ is on', () => {
    expect(
      getLapse(make({ endsAt: now + day, isActive: true }), now),
    ).toBeUndefined();
  });

  it('names the day a plan ended', () => {
    expect(getLapse(make({ endsAt: now - day }), now)).toStrictEqual({
      endedOn: '2026-12-27',
    });
  });

  it('names no day after a refund, whose end is still to come', () => {
    expect(getLapse(make({ endsAt: now + day }), now)).toStrictEqual({});
  });

  it('is nothing until the store has answered after the end', () => {
    expect(
      getLapse(make({ checkedAt: now - 2 * day, endsAt: now - day }), now),
    ).toBeUndefined();
  });
});
