import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';
import { selectLapseShown } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { type StretchState } from '@/store/types';
import { getLapse } from './getLapse';

// The store doesn't say whether a trial ended. The phone still has its earlier
// answer when the new one arrives, so the end of a trial is remembered here.
const trial: { endsAt?: number } = {};

const rememberTrial = ({ access }: StretchState): void => {
  if (access?.subscription.isTrial) {
    trial.endsAt = access.subscription.endsAt;
  }
};

rememberTrial(useStretch.getState());
useStretch.subscribe(rememberTrial);

/** Opens the lapse screen once for each end of Stretch+, over the first screen someone sees after it. */
export const useLapseQuestion = (): void => {
  const navigation = useAppNavigation();
  const access = useStretch((state) => state.access);
  const wasShown = useStretch(selectLapseShown);
  const isDue = !wasShown && getLapse(access, now()) !== undefined;
  const endsAt = access?.subscription.endsAt;

  useFocusEffect(
    useCallback(() => {
      if (isDue) {
        navigation.navigate('Lapse', { wasTrial: trial.endsAt === endsAt });
      }
    }, [endsAt, isDue, navigation]),
  );
};
