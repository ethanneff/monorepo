import { type PurchasesProvider } from '@shared/services';
import { confirm } from '@/ui/confirm';
import { getSavedStore, saveStore } from './memory';
import { standInStore } from './standInStore';

const ask = (question: string, yes: string): Promise<boolean> =>
  confirm({
    action: yes,
    detail: question,
    keep: 'Not now',
    title: 'Stand-in store',
  });

export const standIn = standInStore({
  ask: process.env.NODE_ENV === 'test' ? undefined : ask,
  load: getSavedStore,
  save: saveStore,
});

/**
Buys from the stand-in store once a scenario has set it, or always with
`EXPO_PUBLIC_STAND_IN_STORE=true` or without RevenueCat's keys.
*/
export const switchStores = (real?: PurchasesProvider): PurchasesProvider => {
  if (!real || process.env.EXPO_PUBLIC_STAND_IN_STORE === 'true') {
    return standIn;
  }

  const pick = (): PurchasesProvider => (getSavedStore() ? standIn : real);

  return {
    getPackages: () => pick().getPackages(),
    getSubscription: (entitlement) => pick().getSubscription(entitlement),
    hasAccess: (entitlement) => pick().hasAccess(entitlement),
    identify: (user) => real.identify?.(user),
    manage: (page) => pick().manage(page),
    onChange: (listener) => {
      const stops = [real.onChange(listener), standIn.onChange(listener)];

      return () => {
        for (const stop of stops) {
          stop();
        }
      };
    },
    purchase: (packageId) => pick().purchase(packageId),
    reset: () => real.reset?.(),
    restore: () => pick().restore(),
    start: () => real.start?.(),
  };
};
