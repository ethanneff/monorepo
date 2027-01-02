import { useFocusEffect } from '@react-navigation/native';
import { type Subscription } from '@shared/services';
import { now } from '@shared/time';
import { useCallback, useState } from 'react';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { describePlan } from './describePlan';

type Answer = { price?: string; subscription?: Subscription };

/** Without the packages the plan still shows, only without its price. */
const getPrice = async ({
  isActive,
  isTrial,
  packageId,
}: Subscription): Promise<string | undefined> => {
  if (!isActive || !isTrial) {
    return undefined;
  }

  try {
    const packages = await services.purchases.getPackages();

    return packages.find(({ id }) => id === packageId)?.price;
  } catch {
    return undefined;
  }
};

const ask = async (): Promise<Answer> => {
  try {
    const subscription = await services.purchases.getSubscription('premium');

    return { price: await getPrice(subscription), subscription };
  } catch {
    return {};
  }
};

/** What the store says about Oddquest+ now. Asks each time the screen shows. */
export const usePlanLine = (): string => {
  const [answer, setAnswer] = useState<Answer>();

  useFocusEffect(
    useCallback(() => {
      let isCurrent = true;

      const load = async (): Promise<void> => {
        const next = await ask();

        if (isCurrent) {
          setAnswer(next);
        }
      };

      void load();

      // A purchase, a restore, or a cancellation, also in the store's own page.
      const stop = services.purchases.onChange(() => {
        void load();
      });

      // The app also asks when it comes to the front, and a plan can have ended.
      const stopAccess = useStretch.subscribe(({ access }, previous) => {
        if (access !== previous.access) {
          void load();
        }
      });

      return () => {
        isCurrent = false;
        stop();
        stopAccess();
      };
    }, []),
  );

  return answer ? describePlan({ now: now(), ...answer }) : 'Checking…';
};
