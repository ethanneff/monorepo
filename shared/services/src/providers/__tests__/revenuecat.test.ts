import { describe, expect, it, jest } from '@jest/globals';
import { Linking, Platform } from 'react-native';
import Purchases from 'react-native-purchases';
import { OfflineError } from '../../OfflineError';
import { revenuecat } from '../revenuecat';
import {
  customerInfo,
  iosMonthly,
  trialEnd,
} from '../testing/revenuecatShapes';

jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: {
    addCustomerInfoUpdateListener: jest.fn(),
    configure: jest.fn(),
    getCustomerInfo: jest.fn(),
    getOfferings: jest.fn(),
    isAnonymous: jest.fn(() => Promise.resolve(false)),
    logIn: jest.fn(() => Promise.resolve()),
    logOut: jest.fn(() => Promise.resolve()),
    purchasePackage: jest.fn(() => Promise.resolve()),
    PURCHASES_ERROR_CODE: {
      NETWORK_ERROR: '10',
      OFFLINE_CONNECTION_ERROR: '35',
    },
    removeCustomerInfoUpdateListener: jest.fn(),
    restorePurchases: jest.fn(() => Promise.resolve()),
    setAttributes: jest.fn(() => Promise.resolve()),
  },
}));

const keys = { androidKey: 'goog_1', iosKey: 'appl_1' };

const monthly = { ...iosMonthly, identifier: 'monthly' };

const offer = (availablePackages: null | unknown[]) => {
  jest.mocked(Purchases.getOfferings).mockResolvedValue({
    all: {},
    current: availablePackages ? { availablePackages } : null,
  } as never);
};

const spyOnOpen = () =>
  jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);

const setManagementUrl = (managementURL: null | string) => {
  jest
    .mocked(Purchases.getCustomerInfo)
    .mockResolvedValueOnce({ managementURL } as never);
};

describe('revenuecat', () => {
  it.each([
    ['ios', 'appl_1'],
    ['android', 'goog_1'],
  ] as const)('configures with the %s key', (os, apiKey) => {
    expect.assertions(1);

    jest.replaceProperty(Platform, 'OS', os);

    void revenuecat(keys).start?.();

    expect(Purchases.configure).toHaveBeenCalledWith({ apiKey });
  });

  it('reports access from active entitlements', async () => {
    expect.assertions(2);

    const provider = revenuecat(keys);
    jest.spyOn(Date, 'now').mockReturnValue(trialEnd);
    jest
      .mocked(Purchases.getCustomerInfo)
      .mockResolvedValue(customerInfo({}) as never);

    await expect(provider.hasAccess('premium')).resolves.toBe(true);
    await expect(provider.hasAccess('gold')).resolves.toBe(false);
  });

  it('lists packages, or none without an offering', async () => {
    expect.assertions(2);

    const provider = revenuecat(keys);
    offer([monthly]);

    await expect(provider.getPackages()).resolves.toStrictEqual([
      {
        amount: 9.99,
        currency: 'USD',
        id: 'monthly',
        period: 'month',
        price: '$9.99',
        title: 'Monthly',
      },
    ]);

    offer(null);

    await expect(provider.getPackages()).resolves.toStrictEqual([]);
  });

  it('buys a package by id', async () => {
    expect.assertions(2);

    offer([monthly]);

    await expect(revenuecat(keys).purchase('monthly')).resolves.toBe(
      'purchased',
    );
    expect(Purchases.purchasePackage).toHaveBeenCalledWith(
      expect.objectContaining(monthly),
    );
  });

  it('returns cancelled when the person backs out', async () => {
    expect.assertions(1);

    offer([monthly]);
    jest
      .mocked(Purchases.purchasePackage)
      .mockRejectedValueOnce(
        Object.assign(new Error('cancelled'), { userCancelled: true }),
      );

    await expect(revenuecat(keys).purchase('monthly')).resolves.toBe(
      'cancelled',
    );
  });

  it('throws other purchase errors', async () => {
    expect.assertions(1);

    offer([monthly]);
    jest
      .mocked(Purchases.purchasePackage)
      .mockRejectedValueOnce(new Error('card declined'));

    await expect(revenuecat(keys).purchase('monthly')).rejects.toThrow(
      'card declined',
    );
  });

  it('throws for a package that is not offered', async () => {
    expect.assertions(1);

    offer([monthly]);

    await expect(revenuecat(keys).purchase('nope')).rejects.toThrow(
      'Unknown package: nope',
    );
  });

  it.each([
    ['getPackages', 'getOfferings', '10'],
    ['getSubscription', 'getCustomerInfo', '35'],
    ['identify', 'logIn', '10'],
    ['purchase', 'purchasePackage', '10'],
    ['reset', 'logOut', '10'],
    ['restore', 'restorePurchases', '35'],
  ] as const)(
    'tells a missing connection apart in %s',
    async (method, request, code) => {
      expect.assertions(2);

      const provider = revenuecat(keys);
      const ask = async () => {
        await {
          getPackages: () => provider.getPackages(),
          getSubscription: () => provider.getSubscription('premium'),
          identify: () => provider.identify?.({ id: '1' }),
          purchase: () => provider.purchase('monthly'),
          reset: () => provider.reset?.(),
          restore: () => provider.restore(),
        }[method]();
      };
      const fail = (error: Error) => {
        jest.spyOn(Purchases, request).mockRejectedValueOnce(error);
      };
      offer([monthly]);

      fail(Object.assign(new Error('no network'), { code }));

      await expect(ask()).rejects.toThrow(OfflineError);

      fail(Object.assign(new Error('bad key'), { code: '11' }));

      await expect(ask()).rejects.not.toBeInstanceOf(OfflineError);
    },
  );

  it('links someone to their analytics, or not anymore', async () => {
    expect.assertions(2);

    const provider = revenuecat(keys);

    await provider.setAnalyticsId?.('anonymous-1');

    expect(Purchases.setAttributes).toHaveBeenLastCalledWith({
      $posthogUserId: 'anonymous-1',
    });

    await provider.setAnalyticsId?.(null);

    expect(Purchases.setAttributes).toHaveBeenLastCalledWith({
      $posthogUserId: null,
    });
  });

  it('does not log out an anonymous user', async () => {
    expect.assertions(2);

    const provider = revenuecat(keys);
    jest.mocked(Purchases.isAnonymous).mockResolvedValueOnce(true);

    await provider.reset?.();

    expect(Purchases.logOut).not.toHaveBeenCalled();

    await provider.reset?.();

    expect(Purchases.logOut).toHaveBeenCalledTimes(1);
  });

  describe('manage', () => {
    it('opens the page of the store that sold the subscription', async () => {
      expect.assertions(1);

      const open = spyOnOpen();
      jest.replaceProperty(Platform, 'OS', 'ios');
      setManagementUrl(
        'https://play.google.com/store/account/subscriptions?x=1',
      );

      await revenuecat(keys).manage();

      expect(open).toHaveBeenCalledWith(
        'https://play.google.com/store/account/subscriptions?x=1',
      );
    });

    it.each([
      ['ios', 'https://apps.apple.com/account/subscriptions'],
      ['android', 'https://play.google.com/store/account/subscriptions'],
    ] as const)('falls back to the store page on %s', async (os, url) => {
      expect.assertions(2);

      const open = spyOnOpen();
      jest.replaceProperty(Platform, 'OS', os);
      setManagementUrl(null);

      await revenuecat(keys).manage();

      expect(open).toHaveBeenLastCalledWith(url);

      jest
        .mocked(Purchases.getCustomerInfo)
        .mockRejectedValueOnce(new Error('offline'));
      open.mockClear();

      await revenuecat(keys).manage();

      expect(open).toHaveBeenLastCalledWith(url);
    });
  });

  it('listens for changes until it is told to stop', () => {
    expect.assertions(3);

    const listeners = new Set<unknown>();
    jest
      .mocked(Purchases.addCustomerInfoUpdateListener)
      .mockImplementation((listener) => {
        listeners.add(listener);
      });
    jest
      .mocked(Purchases.removeCustomerInfoUpdateListener)
      .mockImplementation((listener) => listeners.delete(listener));
    const emit = () => {
      for (const listener of listeners) (listener as () => void)();
    };
    const listener = jest.fn();
    const provider = revenuecat(keys);

    const stopFirst = provider.onChange(listener);
    const stopSecond = provider.onChange(listener);
    emit();

    expect(listener).toHaveBeenCalledTimes(2);

    stopFirst();
    emit();

    expect(listener).toHaveBeenCalledTimes(3);

    stopSecond();
    emit();

    expect(listener).toHaveBeenCalledTimes(3);
  });
});
