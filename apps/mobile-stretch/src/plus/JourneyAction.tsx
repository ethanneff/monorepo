import { useCallback } from 'react';
import { AccessibilityInfo } from 'react-native';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { getJourneyView, type JourneyView } from './getJourneyView';

type Properties = {
  readonly id: string;
  readonly isPlus: boolean;
  readonly status: JourneyView['status'];
  readonly title: string;
};

/** The next step for a journey: start it, go on with it, or see Stretch+. */
export const JourneyAction = ({ id, isPlus, status, title }: Properties) => {
  const navigation = useAppNavigation();

  const handlePress = useCallback(() => {
    if (status === 'active') {
      navigation.popTo('Tabs', { screen: 'Today' });
    } else if (status === 'open') {
      useStretch.getState().actions.startJourney(id, isPlus);

      const { when } = getJourneyView(useStretch.getState(), {
        id,
        isPlus,
        today: getDay(now()),
      });

      AccessibilityInfo.announceForAccessibility(
        `Journey started. Day 1 ${when === 'today' ? 'is today’s challenge' : 'comes tomorrow'}.`,
      );
    } else {
      navigation.navigate('Offer', { feature: 'journeys', trigger: 'feature' });
    }
  }, [id, isPlus, navigation, status]);

  return (
    <ActionButton
      onPress={handlePress}
      title={title}
    />
  );
};
