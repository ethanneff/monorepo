import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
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

const keys = { androidKey: 'goog_1', iosKey: 'appl_1' };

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

const later = trialEnd + 365 * day;

/** What the phone's clock says, 4 days after the saved answer. */
const now = trialEnd + 3 * day;

const inactive = { isActive: false, periodType: 'NORMAL' };
const inactiveUntilLater = { ...inactive, expirationDateMillis: later };

const saved = customerInfo(inactive);
const renewed = customerInfo(
  { expirationDateMillis: later, periodType: 'NORMAL' },
  { requestedAt: now },
);
const refund = { refundedAt: toDate(trialEnd - 2 * day) };
const grace = { gracePeriodExpiresDate: toDate(trialEnd + day) };
const savedInGrace = customerInfo(
  { ...inactive, expirationDateMillis: trialEnd - 2 * day },
  { subscription: grace },
);

describe('revenuecat renewal', () => {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(now);
    jest.mocked(Purchases.getOfferings).mockResolvedValue({
      all: {},
      current: { availablePackages: [iosYearly] },
    } as never);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe.each([
    ['renewed', renewed, { endsAt: later, isActive: true }],
    [
      'ended',
      customerInfo(inactive, { requestedAt: now }),
      { endsAt: trialEnd, isActive: false },
    ],
    // The server's own time is 4 days behind the phone's.
    [
      'active but the clock is over 3 days ahead',
      saved,
      { endsAt: trialEnd, isActive: true },
    ],
    [
      'in its grace period but the clock is over 3 days ahead',
      savedInGrace,
      { endsAt: trialEnd - 2 * day, isActive: true },
    ],
    [
      'inactive before its end by a correct clock',
      customerInfo(inactiveUntilLater, { requestedAt: now }),
      { endsAt: later, isActive: false },
    ],
    [
      'inactive before its end by a clock 3 days ahead',
      customerInfo(inactiveUntilLater, { requestedAt: now - 3 * day }),
      { endsAt: later, isActive: false },
    ],
    [
      'refunded by a correct clock',
      customerInfo(inactiveUntilLater, {
        requestedAt: now,
        subscription: refund,
      }),
      { endsAt: later, isActive: false, isRefunded: true },
    ],
    [
      'refunded and the clock is over 3 days ahead',
      customerInfo(inactive, { subscription: refund }),
      { endsAt: trialEnd, isActive: false, isRefunded: true },
    ],
  ])('when the server says it is %s', (_name, fetched, expected) => {
    beforeEach(() => {
      setSavedCustomer(saved, () => Promise.resolve(fetched));
    });

    it('describes it after asking', async () => {
      expect.assertions(2);

      await expect(
        revenuecat(keys).getSubscription('premium'),
      ).resolves.toStrictEqual({
        ...expected,
        answeredAt: Date.parse(fetched.requestDate),
        isTrial: false,
        packageId: '$rc_annual',
        willRenew: expected.isActive,
      });
      expect(Purchases.getCustomerInfo).toHaveBeenCalledTimes(2);
    });

    it('checks access after asking', async () => {
      expect.assertions(2);

      await expect(revenuecat(keys).hasAccess('premium')).resolves.toBe(
        expected.isActive,
      );
      expect(Purchases.getCustomerInfo).toHaveBeenCalledTimes(2);
    });
  });

  describe('with a clock that was turned back', () => {
    const active = customerInfo(
      { periodType: 'NORMAL' },
      { requestedAt: now + 2 * day },
    );

    it('believes the server, not the saved answer', async () => {
      expect.assertions(1);

      setSavedCustomer(active, () =>
        Promise.resolve(customerInfo(inactive, { requestedAt: now + 2 * day })),
      );

      await expect(revenuecat(keys).hasAccess('premium')).resolves.toBe(false);
    });

    it('believes a yes that is still ahead of the clock', async () => {
      expect.assertions(2);

      setSavedCustomer(active, () => Promise.resolve(active));

      await expect(revenuecat(keys).hasAccess('premium')).resolves.toBe(true);
      expect(Purchases.getCustomerInfo).toHaveBeenCalledTimes(2);
    });

    it('rejects when the server cannot be reached', async () => {
      expect.assertions(1);

      setSavedCustomer(active, () => Promise.reject(new Error('offline')));

      await expect(revenuecat(keys).hasAccess('premium')).rejects.toThrow(
        'offline',
      );
    });

    it('does not ask again when the clock is only hours off', async () => {
      expect.assertions(1);

      setSavedCustomer(customerInfo({}, { requestedAt: now + day / 2 }), () =>
        Promise.reject(new Error('offline')),
      );

      await expect(revenuecat(keys).hasAccess('premium')).resolves.toBe(true);
    });
  });

  it('can be told to ask the server at once', async () => {
    expect.assertions(1);

    setSavedCustomer(customerInfo({}, { requestedAt: now }), () =>
      Promise.resolve(renewed),
    );

    await expect(
      revenuecat(keys).getSubscription('premium', { skipSaved: true }),
    ).resolves.toHaveProperty('endsAt', later);
  });

  it('asks again when saved data ends in a grace period', async () => {
    expect.assertions(1);

    setSavedCustomer(savedInGrace, () => Promise.resolve(renewed));

    await expect(revenuecat(keys).hasAccess('premium')).resolves.toBe(true);
  });

  it('does not ask again about a refund', async () => {
    expect.assertions(2);

    setSavedCustomer(
      customerInfo(inactiveUntilLater, { subscription: refund }),
      () => Promise.reject(new Error('offline')),
    );

    await expect(revenuecat(keys).hasAccess('premium')).resolves.toBe(false);
    expect(Purchases.getCustomerInfo).toHaveBeenCalledTimes(1);
  });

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
