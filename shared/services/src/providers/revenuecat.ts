import { Platform } from 'react-native';
import Purchases from 'react-native-purchases';
import { type PurchasesProvider } from '../types';

type Options = { androidKey: string; iosKey: string };

const getAvailable = async () => {
  const { current } = await Purchases.getOfferings();
  return current?.availablePackages ?? [];
};

const isCancelled = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  'userCancelled' in error &&
  error.userCancelled === true;

export const revenuecat = ({
  androidKey,
  iosKey,
}: Options): PurchasesProvider => ({
  getPackages: async () => {
    const available = await getAvailable();
    return available.map(({ identifier, product }) => ({
      id: identifier,
      price: product.priceString,
      title: product.title,
    }));
  },
  hasAccess: async (entitlement) => {
    const { entitlements } = await Purchases.getCustomerInfo();
    return Object.hasOwn(entitlements.active, entitlement);
  },
  identify: async ({ id }) => {
    await Purchases.logIn(id);
  },
  purchase: async (packageId) => {
    const available = await getAvailable();
    const item = available.find(({ identifier }) => identifier === packageId);
    if (!item) throw new Error(`Unknown package: ${packageId}`);
    try {
      await Purchases.purchasePackage(item);
      return 'purchased';
    } catch (error) {
      if (isCancelled(error)) return 'cancelled';
      throw error;
    }
  },
  reset: async () => {
    // RevenueCat rejects a log out when nobody is logged in.
    if (await Purchases.isAnonymous()) return;
    await Purchases.logOut();
  },
  restore: async () => {
    await Purchases.restorePurchases();
  },
  start: () => {
    Purchases.configure({
      apiKey: Platform.OS === 'ios' ? iosKey : androidKey,
    });
  },
});
