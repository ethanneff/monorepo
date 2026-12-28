import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import Purchases from 'react-native-purchases';
import { revenuecat } from '../revenuecat';
import {
  androidBasePlan,
  androidYearly,
  customerInfo,
  day,
  iosMonthly,
  iosYearly,
  lifetime,
  trialEnd,
} from '../testing/revenuecatShapes';

jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: {
    getCustomerInfo: jest.fn(),
    getOfferings: jest.fn(),
  },
}));

const keys = { androidKey: 'goog_1', iosKey: 'appl_1' };

const offer = (availablePackages: unknown[]) => {
  jest.mocked(Purchases.getOfferings).mockResolvedValue({
    all: {},
    current: { availablePackages },
  } as never);
};

const setCustomer = (...info: Parameters<typeof customerInfo>) => {
  jest
    .mocked(Purchases.getCustomerInfo)
    .mockResolvedValue(customerInfo(...info) as never);
};

describe('revenuecat subscription', () => {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(trialEnd);
    offer([iosYearly, iosMonthly]);
  });

  it('describes a running trial', async () => {
    expect.assertions(1);

    setCustomer({});

    await expect(
      revenuecat(keys).getSubscription('premium'),
    ).resolves.toStrictEqual({
      answeredAt: trialEnd - day,
      endsAt: trialEnd,
      isActive: true,
      isTrial: true,
      packageId: '$rc_annual',
      willRenew: true,
    });
  });

  it('stays active until the end after someone cancels', async () => {
    expect.assertions(1);

    setCustomer({
      periodType: 'NORMAL',
      unsubscribeDetectedAtMillis: trialEnd - 1000,
      willRenew: false,
    });

    await expect(
      revenuecat(keys).getSubscription('premium'),
    ).resolves.toStrictEqual({
      answeredAt: trialEnd - day,
      endsAt: trialEnd,
      isActive: true,
      isTrial: false,
      packageId: '$rc_annual',
      willRenew: false,
    });
  });

  it('reports when an expired trial ended', async () => {
    expect.assertions(1);

    setCustomer({ isActive: false }, { requestedAt: trialEnd + 1000 });

    await expect(
      revenuecat(keys).getSubscription('premium'),
    ).resolves.toStrictEqual({
      answeredAt: trialEnd + 1000,
      endsAt: trialEnd,
      isActive: false,
      isTrial: false,
      packageId: '$rc_annual',
      willRenew: false,
    });
  });

  it('has no end date for a lifetime purchase', async () => {
    expect.assertions(1);

    offer([lifetime]);
    setCustomer({
      expirationDateMillis: null,
      periodType: 'NORMAL',
      productIdentifier: 'stretch_lifetime',
      willRenew: false,
    });

    await expect(
      revenuecat(keys).getSubscription('premium'),
    ).resolves.toStrictEqual({
      answeredAt: trialEnd - day,
      isActive: true,
      isTrial: false,
      packageId: '$rc_lifetime',
      willRenew: false,
    });
  });

  it('finds the package of an android base plan', async () => {
    expect.assertions(1);

    offer([androidYearly(androidBasePlan)]);
    setCustomer({
      productIdentifier: 'stretch_plus',
      productPlanIdentifier: 'yearly',
      store: 'PLAY_STORE',
    });

    await expect(
      revenuecat(keys).getSubscription('premium'),
    ).resolves.toHaveProperty('packageId', '$rc_annual');
  });

  it('still answers when the packages cannot load', async () => {
    expect.assertions(1);

    setCustomer({});
    jest.mocked(Purchases.getOfferings).mockRejectedValue(new Error('offline'));

    await expect(
      revenuecat(keys).getSubscription('premium'),
    ).resolves.toStrictEqual({
      answeredAt: trialEnd - day,
      endsAt: trialEnd,
      isActive: true,
      isTrial: true,
      willRenew: true,
    });
  });

  it('does not wait long for slow packages', async () => {
    expect.assertions(1);

    jest.useFakeTimers({ now: trialEnd });
    setCustomer({});
    jest.mocked(Purchases.getOfferings).mockReturnValue(new Promise(jest.fn()));

    const answered = jest.fn();
    void revenuecat(keys).getSubscription('premium').then(answered);
    await jest.advanceTimersByTimeAsync(1000);
    jest.useRealTimers();

    expect(answered).toHaveBeenCalledWith({
      answeredAt: trialEnd - day,
      endsAt: trialEnd,
      isActive: true,
      isTrial: true,
      willRenew: true,
    });
  });

  it('is inactive for someone who never subscribed', async () => {
    expect.assertions(1);

    setCustomer(null);

    await expect(
      revenuecat(keys).getSubscription('premium'),
    ).resolves.toStrictEqual({
      isActive: false,
      isTrial: false,
      willRenew: false,
    });
  });

  it('rejects when the store cannot say, instead of saying no', async () => {
    expect.assertions(1);

    jest
      .mocked(Purchases.getCustomerInfo)
      .mockRejectedValueOnce(new Error('offline'));

    await expect(revenuecat(keys).getSubscription('premium')).rejects.toThrow(
      'offline',
    );
  });
});
