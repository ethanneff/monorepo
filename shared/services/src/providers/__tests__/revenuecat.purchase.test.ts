import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import Purchases from 'react-native-purchases';
import { revenuecat } from '../revenuecat';
import { iosMonthly } from '../testing/revenuecatShapes';

jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: {
    getOfferings: jest.fn(),
    purchasePackage: jest.fn(() => Promise.resolve()),
    PURCHASES_ERROR_CODE: {
      NETWORK_ERROR: '10',
      OFFLINE_CONNECTION_ERROR: '35',
      PAYMENT_PENDING_ERROR: '20',
    },
  },
}));

const keys = { androidKey: 'goog_1', iosKey: 'appl_1' };

const monthly = { ...iosMonthly, identifier: 'monthly' };

describe('buying from revenuecat', () => {
  beforeEach(() => {
    jest.mocked(Purchases.getOfferings).mockResolvedValue({
      all: {},
      current: { availablePackages: [monthly] },
    } as never);
  });

  it('buys a package by id', async () => {
    expect.assertions(2);

    await expect(revenuecat(keys).purchase('monthly')).resolves.toBe(
      'purchased',
    );
    expect(Purchases.purchasePackage).toHaveBeenCalledWith(
      expect.objectContaining(monthly),
    );
  });

  it('returns cancelled when the person backs out', async () => {
    expect.assertions(1);

    jest
      .mocked(Purchases.purchasePackage)
      .mockRejectedValueOnce(
        Object.assign(new Error('cancelled'), { userCancelled: true }),
      );

    await expect(revenuecat(keys).purchase('monthly')).resolves.toBe(
      'cancelled',
    );
  });

  it('returns pending when a payment waits for approval', async () => {
    expect.assertions(1);

    jest.mocked(Purchases.purchasePackage).mockRejectedValueOnce(
      Object.assign(new Error('The payment is pending.'), {
        code: '20',
        userCancelled: false,
      }),
    );

    await expect(revenuecat(keys).purchase('monthly')).resolves.toBe('pending');
  });

  it('throws other purchase errors', async () => {
    expect.assertions(1);

    jest
      .mocked(Purchases.purchasePackage)
      .mockRejectedValueOnce(new Error('card declined'));

    await expect(revenuecat(keys).purchase('monthly')).rejects.toThrow(
      'card declined',
    );
  });

  it('throws for a package that is not offered', async () => {
    expect.assertions(1);

    await expect(revenuecat(keys).purchase('nope')).rejects.toThrow(
      'Unknown package: nope',
    );
  });
});
