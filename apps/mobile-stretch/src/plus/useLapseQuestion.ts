import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';
import { selectLapseShown } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { getLapse } from './getLapse';

/** Opens the lapse screen once for each end of Stretch+, over the first screen someone sees after it. */
export const useLapseQuestion = (): void => {
  const navigation = useAppNavigation();
  const access = useStretch((state) => state.access);
  const wasShown = useStretch(selectLapseShown);
  const isDue = !wasShown && getLapse(access, now()) !== undefined;
  const wasTrial = access?.subscription.isTrial === true;

  useFocusEffect(
    useCallback(() => {
      if (isDue) {
        navigation.navigate('Lapse', { wasTrial });
      }
    }, [isDue, navigation, wasTrial]),
  );
};
