/** Products and entitlements with the fields RevenueCat's native code sends. */

const product = {
  currencyCode: 'USD',
  defaultOption: null,
  introPrice: null,
  productCategory: 'SUBSCRIPTION',
};

export const day = 24 * 60 * 60 * 1000;

export const iosTrial = {
  cycles: 1,
  period: 'P2W',
  periodNumberOfUnits: 2,
  periodUnit: 'WEEK',
  price: 0,
  priceString: '$0.00',
};

export const iosYearly = {
  identifier: '$rc_annual',
  product: {
    ...product,
    identifier: 'stretch_yearly',
    introPrice: iosTrial,
    price: 39.99,
    priceString: '$39.99',
    subscriptionPeriod: 'P1Y',
    title: 'Yearly',
  },
};

export const iosMonthly = {
  identifier: '$rc_monthly',
  product: {
    ...product,
    identifier: 'stretch_monthly',
    price: 9.99,
    priceString: '$9.99',
    subscriptionPeriod: 'P1M',
    title: 'Monthly',
  },
};

export const lifetime = {
  identifier: '$rc_lifetime',
  product: {
    ...product,
    identifier: 'stretch_lifetime',
    price: 99.99,
    priceString: '$99.99',
    productCategory: 'NON_SUBSCRIPTION',
    subscriptionPeriod: null,
    title: 'Lifetime',
  },
};

const fullPricePhase = {
  billingCycleCount: null,
  billingPeriod: { iso8601: 'P1Y', unit: 'YEAR', value: 1 },
  offerPaymentMode: null,
  price: {
    amountMicros: 39_990_000,
    currencyCode: 'USD',
    formatted: '$39.99',
  },
  recurrenceMode: 1,
};

const freePhase = {
  billingCycleCount: 1,
  billingPeriod: { iso8601: 'P14D', unit: 'DAY', value: 14 },
  offerPaymentMode: 'FREE_TRIAL',
  price: { amountMicros: 0, currencyCode: 'USD', formatted: 'Free' },
  recurrenceMode: 2,
};

const tags: string[] = [];

export const androidBasePlan = {
  freePhase: null,
  fullPricePhase,
  id: 'yearly',
  introPhase: null,
  isBasePlan: true,
  pricingPhases: [fullPricePhase],
  tags,
};

export const androidTrial = {
  ...androidBasePlan,
  freePhase,
  id: 'yearly:trial',
  isBasePlan: false,
  pricingPhases: [freePhase, fullPricePhase],
};

/** Google leaves out the options this person can't have. */
export const androidYearly = (
  defaultOption: typeof androidBasePlan | typeof androidTrial,
  subscriptionOptions = [defaultOption],
) => ({
  identifier: '$rc_annual',
  product: {
    ...iosYearly.product,
    defaultOption,
    identifier: 'stretch_plus:yearly',
    introPrice: null,
    subscriptionOptions,
  },
});

/** Another base plan of the same Google subscription. */
export const androidPlan = (
  id: string,
  billingPeriod: { iso8601: string; unit: string; value: number },
) => {
  const phase = { ...fullPricePhase, billingPeriod };
  const option = {
    ...androidBasePlan,
    fullPricePhase: phase,
    id,
    pricingPhases: [phase],
  };
  return {
    identifier: id,
    product: {
      ...product,
      defaultOption: option,
      identifier: `stretch_plus:${id}`,
      price: 39.99,
      priceString: '$39.99',
      subscriptionOptions: [option],
      subscriptionPeriod: billingPeriod.iso8601,
      title: id,
    },
  };
};

export const trialEnd = Date.UTC(2027, 0, 10);

const iosEntitlement = {
  billingIssueDetectedAtMillis: null,
  expirationDateMillis: trialEnd,
  identifier: 'premium',
  isActive: true,
  latestPurchaseDateMillis: trialEnd - 14 * day,
  periodType: 'TRIAL',
  productIdentifier: 'stretch_yearly',
  productPlanIdentifier: null,
  store: 'APP_STORE',
  unsubscribeDetectedAtMillis: null,
  willRenew: true,
};

type Answer = {
  requestedAt?: number;
  subscription?: { gracePeriodExpiresDate?: string; refundedAt?: string };
};

type Entitlement = Partial<Record<keyof typeof iosEntitlement, unknown>>;

/** RevenueCat writes dates without milliseconds. */
export const toDate = (time: number) =>
  new Date(time).toISOString().replace('.000Z', 'Z');

export const customerInfo = (
  entitlement: Entitlement | null,
  { requestedAt = trialEnd - day, subscription }: Answer = {},
) => {
  const premium = { ...iosEntitlement, ...entitlement };
  const all = entitlement ? { premium } : {};
  const isSubscription = entitlement && premium.expirationDateMillis !== null;
  return {
    allPurchasedProductIdentifiers: entitlement
      ? [premium.productIdentifier]
      : [],
    entitlements: { active: premium.isActive ? all : {}, all },
    managementURL: null,
    requestDate: toDate(requestedAt),
    subscriptionsByProductIdentifier: isSubscription
      ? {
          [String(premium.productIdentifier)]: {
            gracePeriodExpiresDate: null,
            refundedAt: null,
            ...subscription,
          },
        }
      : {},
  };
};
