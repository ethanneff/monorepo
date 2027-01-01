import { describe, expect, it } from '@jest/globals';
import { type Subscription } from '@shared/services';
import { at } from '@/store/testing';
import { describePlan } from '../describePlan';

const now = at('2026-12-28');

const plan = (changes: Partial<Subscription>): Subscription => ({
  endsAt: at('2027-01-11'),
  isActive: true,
  isTrial: false,
  willRenew: true,
  ...changes,
});

const say = (changes: Partial<Subscription>, price?: string) =>
  describePlan({ now, price, subscription: plan(changes) });

describe('describePlan', () => {
  it('says free, whatever the dates say, once a plan is not active', () => {
    expect(say({ isActive: false })).toBe('Free');
    expect(say({ isActive: false, isTrial: true })).toBe('Free');
    expect(say({ endsAt: undefined, isActive: false })).toBe('Free');
  });

  it('says what a trial turns into, and when', () => {
    expect(say({ isTrial: true }, '$39.99')).toBe(
      'Trial, then $39.99 on January 11, 2027',
    );
  });

  it('never makes up a price', () => {
    expect(say({ isTrial: true })).toBe('Trial, renews on January 11, 2027');
  });

  it('says when a plan renews or ends', () => {
    expect(say({})).toBe('Renews on January 11, 2027');
    expect(say({ willRenew: false })).toBe('Ends on January 11, 2027');
    expect(say({ isTrial: true, willRenew: false }, '$39.99')).toBe(
      'Ends on January 11, 2027',
    );
    expect(say({ endsAt: at('2026-12-31') })).toBe('Renews on December 31');
  });

  it('says that a payment failed, while it is on and when it is off', () => {
    // During the store's extra days the end has already passed.
    expect(say({ endsAt: at('2026-12-27'), paymentFailed: true })).toBe(
      'On for now. Your last payment didn’t go through',
    );
    expect(say({ isActive: false, paymentFailed: true })).toBe(
      'Free. Your last payment didn’t go through',
    );
  });

  it('says that a plan was refunded', () => {
    expect(say({ isActive: false, isRefunded: true })).toBe(
      'Free. Your last payment was refunded',
    );
  });

  it('does not guess', () => {
    const unknown = 'We can’t check right now';

    expect(describePlan({ now })).toBe(unknown);
    // The date has passed, and the store has not said what came after it.
    expect(say({ endsAt: at('2026-12-27') })).toBe(unknown);
  });

  it('says that a plan without an end is on', () => {
    expect(say({ endsAt: undefined })).toBe('On');
  });
});
