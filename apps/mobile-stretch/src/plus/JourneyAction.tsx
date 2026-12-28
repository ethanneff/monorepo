import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { type JourneyView } from './getJourneyView';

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
