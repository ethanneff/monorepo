import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useRef } from 'react';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { getLapse } from './getLapse';

/**
Opens the lapse screen once, over the first screen someone sees after Stretch+
ended. The store doesn't say whether a trial ended, but the phone still has its
earlier answer when the new one arrives.
*/
export const useLapseQuestion = (): void => {
  const navigation = useAppNavigation();
  const access = useStretch((state) => state.access);
  const wasAsked = useStretch(({ offers }) => offers.lapseAsked);
  const trialEndRef = useRef<number>(undefined);
  const isDue = !wasAsked && getLapse(access, now()) !== undefined;
  const endsAt = access?.subscription.endsAt;

  useEffect(() => {
    if (access?.subscription.isTrial) {
      trialEndRef.current = access.subscription.endsAt;
    }
  }, [access]);

  useFocusEffect(
    useCallback(() => {
      if (isDue) {
        navigation.navigate('Lapse', {
          wasTrial: endsAt !== undefined && trialEndRef.current === endsAt,
        });
      }
    }, [endsAt, isDue, navigation]),
  );
};
