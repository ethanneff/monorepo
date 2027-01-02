import { useFocusEffect } from '@react-navigation/native';
import { now } from '@shared/time';
import { useCallback, useRef, useState } from 'react';
import { track } from '@/analytics';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { selectRecapDue } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { EmptyState } from '@/ui/EmptyState';
import { icons } from '@/ui/icons';
import { Page } from '@/ui/Page';
import { LookBack } from './LookBack';
import { PaceQuestion } from './PaceQuestion';
import { SharePicture } from './SharePicture';
import { useRecap } from './useRecap';
import { getLatestWeek } from './weeks';

export const RecapScreen = ({ route }: ScreenProperties<'Recap'>) => {
  const { step, week } = route.params;
  const recap = useRecap(week);
  const { activeDays, answer } = recap;
  const navigation = useAppNavigation();
  const isEmpty = activeDays === 0;
  const isSharing = step === 'share';
  const isTrackedRef = useRef(false);
  const [isAsking, setIsAsking] = useState(
    () => !answer && getLatestWeek(useStretch.getState(), now()) === week,
  );
  const [isNew, setIsNew] = useState(false);
  const isShown = !isEmpty && !isSharing && !isAsking;

  // Until the week itself was shown, Today keeps inviting someone to it.
  useFocusEffect(
    useCallback(() => {
      const state = useStretch.getState();

      if (!isAsking && selectRecapDue(state, now()) === week) {
        state.actions.showRecap(week);
      }
    }, [isAsking, week]),
  );

  useFocusEffect(
    useCallback(() => {
      if (!isShown || isTrackedRef.current) return;

      isTrackedRef.current = true;
      track('recap_viewed', { active_days: activeDays });
    }, [activeDays, isShown]),
  );

  const handleAnswered = useCallback(() => {
    setIsAsking(false);
    setIsNew(true);
  }, []);

  const handleAskAgain = useCallback(() => {
    setIsAsking(true);
    setIsNew(true);
  }, []);

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  if (isEmpty) {
    return (
      <Page>
        <EmptyState
          action={{ onPress: handleBack, title: 'Go back' }}
          detail="A week shows up here once it has a challenge in it."
          icon={icons.recap}
          title="Nothing from that week"
        />
      </Page>
    );
  }

  if (isSharing) return <SharePicture recap={recap} />;

  return isAsking ? (
    <PaceQuestion
      isNew={isNew}
      onAnswered={handleAnswered}
      week={week}
    />
  ) : (
    <LookBack
      isNew={isNew}
      onAskAgain={handleAskAgain}
      recap={recap}
    />
  );
};
