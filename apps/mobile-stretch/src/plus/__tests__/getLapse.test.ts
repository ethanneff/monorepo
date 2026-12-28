import { describe, expect, it } from '@jest/globals';
import { type Subscription } from '@shared/services';
import { getLapse } from '../getLapse';

const now = new Date(2026, 11, 28, 9).getTime();
const day = 24 * 60 * 60 * 1000;

const make = (change: Partial<Subscription> = {}): Subscription => ({
  isActive: false,
  isTrial: false,
  willRenew: false,
  ...change,
});

describe('getLapse', () => {
  it('is nothing for someone who never had Stretch+', () => {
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
      wasTrial: false,
    });
  });

  it('names no day after a refund, whose end is still to come', () => {
    expect(getLapse(make({ endsAt: now + day }), now)).toStrictEqual({
      wasTrial: false,
    });
  });
});
