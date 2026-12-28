import { Linking, Platform } from 'react-native';
import Purchases, {
  type CustomerInfo,
  type PurchasesEntitlementInfo,
  type PurchasesPackage,
  type PurchasesStoreProduct,
} from 'react-native-purchases';
import { type Package, type PurchasesProvider } from '../types';
import { withTimeout } from '../withTimeout';

type Options = { androidKey: string; iosKey: string };

const APP_STORE_URL = 'https://apps.apple.com/account/subscriptions';
const PLAY_STORE_URL = 'https://play.google.com/store/account/subscriptions';

/** RevenueCat trusts the phone's clock over data older than this. */
const CLOCK_LIMIT = 3 * 24 * 60 * 60 * 1000;

const OFFERINGS_WAIT = 1000;

const PERIODS = new Map<string, Package['period']>([
  ['P1M', 'month'],
  ['P1W', 'week'],
  ['P1Y', 'year'],
  ['P7D', 'week'],
  ['P12M', 'year'],
]);

/** Months differ in length, so the shortest one is all a trial can promise. */
const UNIT_DAYS = new Map([
  ['DAY', 1],
  ['MONTH', 28],
  ['WEEK', 7],
  ['YEAR', 365],
]);

const getAvailable = async () => {
  const { current } = await Purchases.getOfferings();
  return current?.availablePackages ?? [];
};

const getPeriod = ({
  productCategory,
  subscriptionPeriod,
}: PurchasesStoreProduct): Package['period'] => {
  if (subscriptionPeriod) return PERIODS.get(subscriptionPeriod) ?? 'other';
  const { NON_SUBSCRIPTION } = Purchases.PRODUCT_CATEGORY;
  return productCategory === NON_SUBSCRIPTION ? 'lifetime' : 'other';
};

/** The products whose free trial Apple will still give this person. */
const getIosTrials = async (available: PurchasesPackage[]) => {
  const ids = available
    .filter(({ product }) => product.introPrice?.price === 0)
    .map(({ product }) => product.identifier);
  if (ids.length === 0) return new Set<string>();
  try {
    const eligibility =
      await Purchases.checkTrialOrIntroductoryPriceEligibility(ids);
    const { INTRO_ELIGIBILITY_STATUS_ELIGIBLE } =
      Purchases.INTRO_ELIGIBILITY_STATUS;
    return new Set(
      ids.filter(
        (id) =>
          Object.hasOwn(eligibility, id) &&
          eligibility[id].status === INTRO_ELIGIBILITY_STATUS_ELIGIBLE,
      ),
    );
  } catch {
    // Without an answer the offer shows no trial, and can still be bought.
    return new Set<string>();
  }
};

const toDays = (unit: string, count: number) => {
  const days = UNIT_DAYS.get(unit);
  return days && days * count;
};

const getIosTrialDays = ({ introPrice }: PurchasesStoreProduct) =>
  introPrice
    ? toDays(introPrice.periodUnit, introPrice.periodNumberOfUnits)
    : undefined;

/**
Google returns only the options this person can have. `purchasePackage` buys
the default one, so a trial on any other option would never start.
*/
const getAndroidTrialDays = ({ defaultOption }: PurchasesStoreProduct) => {
  const period = defaultOption?.freePhase?.billingPeriod;
  return period && toDays(period.unit, period.value);
};

/** Google product IDs are `<subscription>:<base plan>`. */
const getSubscriptionId = (productId: string) => productId.split(':', 1)[0];

/**
RevenueCat keeps Google's options in memory, so a trial can still be listed
after it was used. Buying any plan of a subscription can use up its trial.
*/
const getAndroidTrials = async (available: PurchasesPackage[]) => {
  const ids = available
    .filter(({ product }) => getAndroidTrialDays(product))
    .map(({ product }) => product.identifier);
  if (ids.length === 0) return new Set<string>();
  try {
    const { allPurchasedProductIdentifiers } =
      await Purchases.getCustomerInfo();
    const bought = new Set(
      allPurchasedProductIdentifiers.map((id) => getSubscriptionId(id)),
    );
    return new Set(ids.filter((id) => !bought.has(getSubscriptionId(id))));
  } catch {
    // Without an answer the offer shows no trial, and can still be bought.
    return new Set<string>();
  }
};

const getTrials = async (available: PurchasesPackage[]) => {
  const isIos = Platform.OS === 'ios';
  const getDays = isIos ? getIosTrialDays : getAndroidTrialDays;
  const trials = await (isIos ? getIosTrials : getAndroidTrials)(available);
  return (product: PurchasesStoreProduct) =>
    trials.has(product.identifier) ? getDays(product) : undefined;
};

const findEntitlement = (
  { entitlements, requestDate, subscriptionsByProductIdentifier }: CustomerInfo,
  name: string,
) => {
  if (!Object.hasOwn(entitlements.all, name)) return undefined;
  const info = entitlements.all[name];
  const isActive = Object.hasOwn(entitlements.active, name);
  const answeredAt = Date.parse(requestDate);
  const subscription = Object.hasOwn(
    subscriptionsByProductIdentifier,
    info.productIdentifier,
  )
    ? subscriptionsByProductIdentifier[info.productIdentifier]
    : undefined;
  const graceEnd = subscription?.gracePeriodExpiresDate;
  const endsAt = Math.max(
    info.expirationDateMillis ?? 0,
    graceEnd ? Date.parse(graceEnd) : 0,
  );
  return {
    answeredAt,
    info,
    isActive,
    /** It had time left when the server answered, and no refund explains it. */
    isUnsure: !isActive && !subscription?.refundedAt && endsAt > answeredAt,
  };
};

/**
RevenueCat answers with saved data of any age. After 3 days it compares the
saved end with the phone's clock, so a renewal since then looks like an end.
Without the saved data it must ask the server, and rejects if it can't.
*/
const getEntitlement = async (name: string) => {
  const saved = findEntitlement(await Purchases.getCustomerInfo(), name);
  if (!saved?.isUnsure) return saved;
  await Purchases.invalidateCustomerInfoCache();
  const fresh = findEntitlement(await Purchases.getCustomerInfo(), name);
  if (!fresh?.isUnsure) return fresh;
  // Only a clock this far ahead makes RevenueCat end what the server did not.
  const isClockAhead = Date.now() - fresh.answeredAt > CLOCK_LIMIT;
  return { ...fresh, isActive: isClockAhead };
};

const findPackageId = async ({
  productIdentifier,
  productPlanIdentifier,
}: PurchasesEntitlementInfo) => {
  // Google products are named after their base plan too.
  const productId = productPlanIdentifier
    ? `${productIdentifier}:${productPlanIdentifier}`
    : productIdentifier;
  try {
    const available = await withTimeout(
      getAvailable(),
      OFFERINGS_WAIT,
      'Loading packages',
    );
    return available.find(({ product }) => product.identifier === productId)
      ?.identifier;
  } catch {
    // The subscription matters more than which package it came from.
    return undefined;
  }
};

const getManagementUrl = async () => {
  try {
    const { managementURL } = await Purchases.getCustomerInfo();
    return managementURL;
  } catch {
    // Someone who wants to cancel must reach the store, even so.
    return null;
  }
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
    const getTrialDays = await getTrials(available);
    return available.map(({ identifier, product }) => {
      const trialDays = getTrialDays(product);
      return {
        amount: product.price,
        currency: product.currencyCode,
        id: identifier,
        period: getPeriod(product),
        price: product.priceString,
        title: product.title,
        ...(trialDays && { trialDays }),
      };
    });
  },
  getSubscription: async (entitlement) => {
    const found = await getEntitlement(entitlement);
    if (!found) return { isActive: false, isTrial: false, willRenew: false };
    const { info, isActive } = found;
    const packageId = await findPackageId(info);
    return {
      isActive,
      isTrial: isActive && info.periodType === 'TRIAL',
      willRenew: isActive && info.willRenew,
      ...(info.expirationDateMillis !== null && {
        endsAt: info.expirationDateMillis,
      }),
      ...(packageId && { packageId }),
    };
  },
  hasAccess: async (entitlement) => {
    const found = await getEntitlement(entitlement);
    return found?.isActive ?? false;
  },
  identify: async ({ id }) => {
    await Purchases.logIn(id);
  },
  manage: async () => {
    const storeUrl = Platform.OS === 'ios' ? APP_STORE_URL : PLAY_STORE_URL;
    await Linking.openURL((await getManagementUrl()) ?? storeUrl);
  },
  onChange: (listener) => {
    // RevenueCat removes every copy of a function, so each caller gets its own.
    const handleUpdate = () => {
      listener();
    };
    Purchases.addCustomerInfoUpdateListener(handleUpdate);
    return () => {
      Purchases.removeCustomerInfoUpdateListener(handleUpdate);
    };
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
