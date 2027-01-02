import { useFocusEffect } from '@react-navigation/native';
import { now } from '@shared/time';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { selectLapseShown } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { getLapse } from './getLapse';

/** Opens the lapse screen once for each end of Oddquest+, over the first screen someone sees after it. */
export const useLapseQuestion = (): void => {
  const navigation = useAppNavigation();
  const access = useStretch((state) => state.access);
  const wasShown = useStretch(selectLapseShown);
  const isDue = !wasShown && getLapse(access, now()) !== undefined;

  useFocusEffect(
    useCallback(() => {
      if (isDue) {
        navigation.navigate('Lapse');
      }
    }, [isDue, navigation]),
  );
};
