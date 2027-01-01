import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { Linking, Platform } from 'react-native';
import Purchases from 'react-native-purchases';
import { revenuecat } from '../revenuecat';
import {
  customerInfo,
  day,
  iosYearly,
  toDate,
  trialEnd,
} from '../testing/revenuecatShapes';

jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: {
    getCustomerInfo: jest.fn(),
    getOfferings: jest.fn(),
    invalidateCustomerInfoCache: jest.fn(),
  },
}));

const provider = revenuecat({ androidKey: 'goog_1', iosKey: 'appl_1' });

/** RevenueCat turns `willRenew` off as soon as a payment fails. */
const failed = { billingIssueDetectedAtMillis: trialEnd, willRenew: false };

const ask = (
  entitlement: Parameters<typeof customerInfo>[0],
  requestedAt: number,
  subscription = {},
) => {
  jest.spyOn(Date, 'now').mockReturnValue(requestedAt);
  jest
    .mocked(Purchases.getCustomerInfo)
    .mockResolvedValue(
      customerInfo(entitlement, { requestedAt, subscription }) as never,
    );
  return provider.getSubscription('premium');
};

describe('revenuecat after a failed payment', () => {
  beforeEach(() => {
    jest.mocked(Purchases.getOfferings).mockResolvedValue({
      all: {},
      current: { availablePackages: [iosYearly] },
    } as never);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('says so while the store still gives access', async () => {
    expect.assertions(1);

    await expect(
      ask(failed, trialEnd + day, {
        gracePeriodExpiresDate: toDate(trialEnd + 16 * day),
      }),
    ).resolves.toStrictEqual({
      answeredAt: trialEnd + day,
      endsAt: trialEnd,
      isActive: true,
      isTrial: true,
      packageId: '$rc_annual',
      paymentFailed: true,
      willRenew: false,
    });
  });

  it('says so after access ended, while the store may still try', async () => {
    expect.assertions(1);

    await expect(
      ask({ ...failed, isActive: false }, trialEnd + 59 * day),
    ).resolves.toMatchObject({ isActive: false, paymentFailed: true });
  });

  it.each([
    {
      entitlement: { ...failed, isActive: false },
      time: trialEnd + 61 * day,
      what: 'the store gave up after 60 days',
    },
    {
      entitlement: {
        ...failed,
        isActive: false,
        unsubscribeDetectedAtMillis: trialEnd + day,
      },
      time: trialEnd + 2 * day,
      what: 'the person cancelled after it failed',
    },
    {
      entitlement: { ...failed, isActive: false },
      subscription: { refundedAt: toDate(trialEnd + 1000) },
      time: trialEnd + day,
      what: 'the money was given back',
    },
    { entitlement: {}, time: trialEnd - day, what: 'the payment went through' },
  ])('is silent once $what', async ({ entitlement, subscription, time }) => {
    expect.assertions(1);

    await expect(
      ask(entitlement, time, subscription),
    ).resolves.not.toHaveProperty('paymentFailed');
  });

  it('still says so when the store ends the plan for it', async () => {
    expect.assertions(1);

    await expect(
      ask(
        { ...failed, isActive: false, unsubscribeDetectedAtMillis: trialEnd },
        trialEnd + day,
      ),
    ).resolves.toHaveProperty('paymentFailed', true);
  });

  it('tells a refund apart from an ended plan', async () => {
    expect.assertions(2);

    const ended = { isActive: false, periodType: 'NORMAL' };

    await expect(
      ask(ended, trialEnd + day, { refundedAt: toDate(trialEnd - day) }),
    ).resolves.toHaveProperty('isRefunded', true);
    await expect(ask(ended, trialEnd + day)).resolves.not.toHaveProperty(
      'isRefunded',
    );
  });

  describe('changing the card', () => {
    const open = jest.spyOn(Linking, 'openURL');

    beforeEach(() => {
      open.mockResolvedValue();
      jest
        .mocked(Purchases.getCustomerInfo)
        .mockResolvedValue(customerInfo({}) as never);
    });

    it.each([
      ['ios', 'https://apps.apple.com/account/billing'],
      ['android', 'https://play.google.com/store/account/subscriptions'],
    ] as const)('opens the right page on %s', async (os, url) => {
      expect.assertions(1);

      jest.replaceProperty(Platform, 'OS', os);
      await provider.manage('payment');

      expect(open).toHaveBeenCalledWith(url);
    });
  });
});
