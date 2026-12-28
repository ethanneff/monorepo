import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import Purchases from 'react-native-purchases';
import { revenuecat } from '../revenuecat';
import {
  androidBasePlan,
  androidYearly,
  customerInfo,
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
    invalidateCustomerInfoCache: jest.fn(),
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

/** Answers from the phone until its saved copy is thrown away. */
const setSavedCustomer = (
  saved: ReturnType<typeof customerInfo>,
  fetch: () => Promise<ReturnType<typeof customerInfo>>,
) => {
  const getCustomerInfo = jest
    .mocked(Purchases.getCustomerInfo)
    .mockResolvedValue(saved as never);
  jest.mocked(Purchases.invalidateCustomerInfoCache).mockImplementation(() => {
    getCustomerInfo.mockImplementation(fetch as never);
    return Promise.resolve();
  });
};

describe('revenuecat subscription', () => {
  beforeEach(() => {
    offer([iosYearly, iosMonthly]);
  });

  it('describes a running trial', async () => {
    expect.assertions(1);

    setCustomer({});

    await expect(
      revenuecat(keys).getSubscription('premium'),
    ).resolves.toStrictEqual({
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
      endsAt: trialEnd,
      isActive: true,
      isTrial: false,
      packageId: '$rc_annual',
      willRenew: false,
    });
  });

  it('reports when an expired trial ended', async () => {
    expect.assertions(1);

    setCustomer({ isActive: false }, trialEnd + 1000);

    await expect(
      revenuecat(keys).getSubscription('premium'),
    ).resolves.toStrictEqual({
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
      endsAt: trialEnd,
      isActive: true,
      isTrial: true,
      willRenew: true,
    });
  });

  it('does not wait long for slow packages', async () => {
    expect.assertions(1);

    jest.useFakeTimers();
    setCustomer({});
    jest.mocked(Purchases.getOfferings).mockReturnValue(new Promise(jest.fn()));

    const answered = jest.fn();
    void revenuecat(keys).getSubscription('premium').then(answered);
    await jest.advanceTimersByTimeAsync(1000);
    jest.useRealTimers();

    expect(answered).toHaveBeenCalledWith({
      endsAt: trialEnd,
      isActive: true,
      isTrial: true,
      willRenew: true,
    });
  });

  it('is inactive for someone who never subscribed', async () => {
    expect.assertions(1);

    setCustomer();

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

  describe('when saved data ends before the phone can know of a renewal', () => {
    const later = trialEnd + 365 * 24 * 60 * 60 * 1000;
    const saved = customerInfo({ isActive: false, periodType: 'NORMAL' });
    const renewed = customerInfo(
      { expirationDateMillis: later, periodType: 'NORMAL' },
      trialEnd + 1000,
    );
    const ended = customerInfo({ isActive: false }, trialEnd + 1000);

    // A clock running days ahead ends even data that is seconds old.
    it.each([
      ['renewed', renewed, { endsAt: later, isActive: true }],
      ['ended', ended, { endsAt: trialEnd, isActive: false }],
      [
        'active but the clock runs ahead',
        saved,
        { endsAt: trialEnd, isActive: true },
      ],
    ])(
      'asks the server when it is %s',
      async (_name, fetched, { endsAt, isActive }) => {
        expect.assertions(2);

        const fetch = () => Promise.resolve(fetched);
        setSavedCustomer(saved, fetch);

        await expect(
          revenuecat(keys).getSubscription('premium'),
        ).resolves.toStrictEqual({
          endsAt,
          isActive,
          isTrial: false,
          packageId: '$rc_annual',
          willRenew: isActive,
        });
        expect(Purchases.getCustomerInfo).toHaveBeenCalledTimes(2);
      },
    );

    it.each([
      ['renewed', renewed, true],
      ['ended', ended, false],
      ['active but the clock runs ahead', saved, true],
    ])(
      'checks access again when it is %s',
      async (_name, fetched, hasAccess) => {
        expect.assertions(2);

        const fetch = () => Promise.resolve(fetched);
        setSavedCustomer(saved, fetch);

        await expect(revenuecat(keys).hasAccess('premium')).resolves.toBe(
          hasAccess,
        );
        expect(Purchases.getCustomerInfo).toHaveBeenCalledTimes(2);
      },
    );

    it.each(['getSubscription', 'hasAccess'] as const)(
      'rejects %s when the server cannot be reached',
      async (method) => {
        expect.assertions(1);

        setSavedCustomer(saved, () => Promise.reject(new Error('offline')));

        await expect(revenuecat(keys)[method]('premium')).rejects.toThrow(
          'offline',
        );
      },
    );
  });
});
