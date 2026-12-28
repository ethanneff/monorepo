import { describe, expect, it } from '@jest/globals';
import { type StretchState } from '@/store/types';
import { canShowOffer } from '../canShowOffer';

const today = '2026-12-28';

const makeOffers = (
  offers: Partial<StretchState['offers']> = {},
): StretchState['offers'] => ({
  lapseAsked: false,
  recapShown: false,
  ...offers,
});

describe('canShowOffer', () => {
  it.each(['feature', 'onboarding', 'recap'] as const)(
    'shows the first offer for %s',
    (trigger) => {
      expect(canShowOffer({ offers: makeOffers(), today, trigger })).toBe(true);
    },
  );

  it.each(['onboarding', 'recap'] as const)(
    'keeps %s to one offer a day',
    (trigger) => {
      const offers = makeOffers({ lastShownOn: today });

      expect(canShowOffer({ offers, today, trigger })).toBe(false);
    },
  );

  it('always shows it for a tapped feature', () => {
    const offers = makeOffers({ lastShownOn: today, recapShown: true });

    expect(canShowOffer({ offers, today, trigger: 'feature' })).toBe(true);
  });

  it('shows it again on another day', () => {
    const offers = makeOffers({ lastShownOn: '2026-12-27' });

    expect(canShowOffer({ offers, today, trigger: 'recap' })).toBe(true);
  });

  it('follows only the first weekly recap', () => {
    const offers = makeOffers({ lastShownOn: '2026-12-21', recapShown: true });

    expect(canShowOffer({ offers, today, trigger: 'recap' })).toBe(false);
  });

  it('still shows it after the clock was ahead for a while', () => {
    const offers = makeOffers({ lastShownOn: '2027-03-01' });

    expect(canShowOffer({ offers, today, trigger: 'recap' })).toBe(true);
  });
});
