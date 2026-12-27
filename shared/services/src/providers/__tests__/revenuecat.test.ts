import { describe, expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';
import Purchases from 'react-native-purchases';
import { revenuecat } from '../revenuecat';

jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: {
    configure: jest.fn(),
    getCustomerInfo: jest.fn(() =>
      Promise.resolve({ entitlements: { active: { premium: {} } } }),
    ),
    getOfferings: jest.fn(),
    isAnonymous: jest.fn(() => Promise.resolve(false)),
    logIn: jest.fn(() => Promise.resolve()),
    logOut: jest.fn(() => Promise.resolve()),
    purchasePackage: jest.fn(() => Promise.resolve()),
    restorePurchases: jest.fn(() => Promise.resolve()),
  },
}));

const keys = { androidKey: 'goog_1', iosKey: 'appl_1' };

const monthly = {
  identifier: 'monthly',
  product: { priceString: '$4.99', title: 'Monthly' },
};

const offer = (availablePackages: null | unknown[]) => {
  jest.mocked(Purchases.getOfferings).mockResolvedValue({
    all: {},
    current: availablePackages ? { availablePackages } : null,
  } as never);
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

    await expect(provider.hasAccess('premium')).resolves.toBe(true);
    await expect(provider.hasAccess('gold')).resolves.toBe(false);
  });

  it('lists packages, or none without an offering', async () => {
    expect.assertions(2);

    const provider = revenuecat(keys);
    offer([monthly]);

    await expect(provider.getPackages()).resolves.toStrictEqual([
      { id: 'monthly', price: '$4.99', title: 'Monthly' },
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

  it('does not log out an anonymous user', async () => {
    expect.assertions(2);

    const provider = revenuecat(keys);
    jest.mocked(Purchases.isAnonymous).mockResolvedValueOnce(true);

    await provider.reset?.();

    expect(Purchases.logOut).not.toHaveBeenCalled();

    await provider.reset?.();

    expect(Purchases.logOut).toHaveBeenCalledTimes(1);
  });
});
