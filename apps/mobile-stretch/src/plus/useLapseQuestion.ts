import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import { useAccess } from '@/access';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { getLapse } from './getLapse';

/** Opens the lapse screen once, over the first screen someone sees after Stretch+ ended. */
export const useLapseQuestion = (): void => {
  const navigation = useAppNavigation();
  const { subscription } = useAccess();
  const wasAsked = useStretch(({ offers }) => offers.lapseAsked);
  const isDue = !wasAsked && getLapse(subscription, now()) !== undefined;

  useFocusEffect(
    useCallback(() => {
      if (isDue) {
        navigation.navigate('Lapse');
      }
    }, [isDue, navigation]),
  );
};
