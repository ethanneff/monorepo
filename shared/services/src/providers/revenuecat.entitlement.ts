import Purchases, { type CustomerInfo } from 'react-native-purchases';
import { reach } from './revenuecat.reach';

/** RevenueCat trusts the phone's clock over data older than this. */
const CLOCK_LIMIT = 3 * 24 * 60 * 60 * 1000;

/** Time zones and slow clocks stay below this. */
const CLOCK_SLACK = 24 * 60 * 60 * 1000;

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
With a clock behind the answer, it would never end. In both cases, ask the
server, and reject if that fails.
*/
export const getEntitlement = async (
  name: string,
  { skipSaved = false } = {},
) => {
  if (!skipSaved) {
    const info = await reach(Purchases.getCustomerInfo());
    const saved = findEntitlement(info, name);
    if (!saved) return saved;
    const isClockBehind = saved.answeredAt - Date.now() > CLOCK_SLACK;
    if (!isClockBehind && !saved.isUnsure) return saved;
  }
  await Purchases.invalidateCustomerInfoCache();
  const fresh = findEntitlement(await reach(Purchases.getCustomerInfo()), name);
  if (!fresh?.isUnsure) return fresh;
  // Only a clock this far ahead makes RevenueCat end what the server did not.
  const isClockAhead = Date.now() - fresh.answeredAt > CLOCK_LIMIT;
  return { ...fresh, isActive: isClockAhead };
};
