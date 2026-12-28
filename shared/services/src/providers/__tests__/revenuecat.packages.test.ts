import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';
import Purchases from 'react-native-purchases';
import { revenuecat } from '../revenuecat';
import {
  androidBasePlan,
  androidTrial,
  androidYearly,
  iosMonthly,
  iosTrial,
  iosYearly,
  lifetime,
} from '../testing/revenuecatShapes';

jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: {
    checkTrialOrIntroductoryPriceEligibility: jest.fn(),
    getOfferings: jest.fn(),
    INTRO_ELIGIBILITY_STATUS: { INTRO_ELIGIBILITY_STATUS_ELIGIBLE: 2 },
    PRODUCT_CATEGORY: { NON_SUBSCRIPTION: 'NON_SUBSCRIPTION' },
  },
}));

const keys = { androidKey: 'goog_1', iosKey: 'appl_1' };

const offer = (availablePackages: unknown[]) => {
  jest.mocked(Purchases.getOfferings).mockResolvedValue({
    all: {},
    current: { availablePackages },
  } as never);
};

const setEligibility = (statuses: Record<string, number>) => {
  jest
    .mocked(Purchases.checkTrialOrIntroductoryPriceEligibility)
    .mockResolvedValue(
      Object.fromEntries(
        Object.entries(statuses).map(([id, status]) => [
          id,
          { description: '', status },
        ]),
      ),
    );
};

describe('revenuecat packages', () => {
  it.each([
    ['P1W', 'week'],
    ['P7D', 'week'],
    ['P1M', 'month'],
    ['P1Y', 'year'],
    ['P12M', 'year'],
    ['P3M', 'other'],
    [null, 'other'],
  ])('reads the period %s as %s', async (subscriptionPeriod, period) => {
    expect.assertions(1);

    offer([
      { ...iosMonthly, product: { ...iosMonthly.product, subscriptionPeriod } },
    ]);

    await expect(revenuecat(keys).getPackages()).resolves.toStrictEqual([
      expect.objectContaining({ period }),
    ]);
  });

  it('knows a one-time purchase lasts a lifetime', async () => {
    expect.assertions(1);

    offer([lifetime]);

    await expect(revenuecat(keys).getPackages()).resolves.toStrictEqual([
      expect.objectContaining({ id: '$rc_lifetime', period: 'lifetime' }),
    ]);
  });

  describe('trial on iphone', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'ios');
    });

    it('offers the trial to someone who can still have it', async () => {
      expect.assertions(1);

      offer([iosYearly, iosMonthly]);
      setEligibility({ stretch_yearly: 2 });

      const [yearly, other] = await revenuecat(keys).getPackages();

      expect([yearly, other]).toStrictEqual([
        {
          amount: 39.99,
          currency: 'USD',
          id: '$rc_annual',
          period: 'year',
          price: '$39.99',
          title: 'Yearly',
          trialDays: 14,
        },
        expect.not.objectContaining({ trialDays: expect.anything() }),
      ]);
    });

    it.each([
      ['unknown', { stretch_yearly: 0 }],
      ['already used', { stretch_yearly: 1 }],
      ['not offered', { stretch_yearly: 3 }],
      ['missing from the answer', {}],
    ])('leaves the trial out when it is %s', async (_name, statuses) => {
      expect.assertions(1);

      offer([iosYearly]);
      setEligibility(statuses);

      const [yearly] = await revenuecat(keys).getPackages();

      expect(yearly).not.toHaveProperty('trialDays');
    });

    it('still lists packages when the eligibility check fails', async () => {
      expect.assertions(2);

      offer([iosYearly]);
      jest
        .mocked(Purchases.checkTrialOrIntroductoryPriceEligibility)
        .mockRejectedValue(new Error('offline'));

      const [yearly] = await revenuecat(keys).getPackages();

      expect(yearly).toHaveProperty('price', '$39.99');
      expect(yearly).not.toHaveProperty('trialDays');
    });

    it('does not call a discounted first period a trial', async () => {
      expect.assertions(1);

      const introPrice = { ...iosTrial, price: 0.99, priceString: '$0.99' };
      offer([{ ...iosYearly, product: { ...iosYearly.product, introPrice } }]);
      setEligibility({ stretch_yearly: 2 });

      const [yearly] = await revenuecat(keys).getPackages();

      expect(yearly).not.toHaveProperty('trialDays');
    });

    it.each([
      ['DAY', 3, 3],
      ['WEEK', 1, 7],
      ['MONTH', 1, 28],
      ['YEAR', 1, 365],
    ])(
      'never promises more days than a trial of %s x %d has',
      async (periodUnit, periodNumberOfUnits, trialDays) => {
        expect.assertions(1);

        const introPrice = { ...iosTrial, periodNumberOfUnits, periodUnit };
        offer([
          { ...iosYearly, product: { ...iosYearly.product, introPrice } },
        ]);
        setEligibility({ stretch_yearly: 2 });

        const [yearly] = await revenuecat(keys).getPackages();

        expect(yearly).toHaveProperty('trialDays', trialDays);
      },
    );
  });

  describe('trial on android', () => {
    beforeEach(() => {
      jest.replaceProperty(Platform, 'OS', 'android');
      // RevenueCat always answers "unknown" on Android.
      setEligibility({ 'stretch_plus:yearly': 0 });
    });

    it('offers the trial google returns for this person', async () => {
      expect.assertions(1);

      offer([androidYearly(androidTrial, [androidTrial, androidBasePlan])]);

      await expect(revenuecat(keys).getPackages()).resolves.toStrictEqual([
        {
          amount: 39.99,
          currency: 'USD',
          id: '$rc_annual',
          period: 'year',
          price: '$39.99',
          title: 'Yearly',
          trialDays: 14,
        },
      ]);
    });

    it('leaves the trial out once it is used', async () => {
      expect.assertions(1);

      offer([androidYearly(androidBasePlan)]);

      const [yearly] = await revenuecat(keys).getPackages();

      expect(yearly).not.toHaveProperty('trialDays');
    });

    it('leaves out a trial that buying the package would not start', async () => {
      expect.assertions(1);

      const ignored = { ...androidTrial, tags: ['rc-ignore-offer'] };
      offer([androidYearly(androidBasePlan, [ignored, androidBasePlan])]);

      const [yearly] = await revenuecat(keys).getPackages();

      expect(yearly).not.toHaveProperty('trialDays');
    });
  });
});
