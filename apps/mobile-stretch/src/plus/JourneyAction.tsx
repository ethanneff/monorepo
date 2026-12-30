import { useCallback } from 'react';
import { AccessibilityInfo } from 'react-native';
import { type Journey } from '@/challenges/journeys';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { confirm } from '@/ui/confirm';
import { getJourneyView, type JourneyView } from './getJourneyView';
import { getSwitchQuestion } from './journeyCopy';

type Properties = {
  readonly isPlus: boolean;
  readonly journey: Journey;
  /** The one under way, when it is another. */
  readonly other?: { done: number; title: string };
  readonly status: JourneyView['status'];
  readonly title: string;
};

const start = (id: string, isPlus: boolean): void => {
  if (useStretch.getState().actions.startJourney(id, isPlus) !== 'done') {
    return;
  }

  const { done, when } = getJourneyView(useStretch.getState(), {
    id,
    isPlus,
    today: getDay(now()),
  });

  AccessibilityInfo.announceForAccessibility(
    `${done === 0 ? 'Journey started.' : 'The journey goes on.'} Day ${done + 1} ${when === 'today' ? 'is today’s challenge' : 'comes tomorrow'}.`,
  );
};

/** The next step for a journey: start it, go on with it, or see Oddquest+. */
export const JourneyAction = ({
  isPlus,
  journey,
  other,
  status,
  title,
}: Properties) => {
  const navigation = useAppNavigation();

  const handlePress = useCallback(async () => {
    if (status === 'active') {
      navigation.popTo('Tabs', { screen: 'Today' });
    } else if (status === 'open') {
      const isSure =
        !other ||
        (await confirm(
          getSwitchQuestion({ isPlus, other, title: journey.title }),
        ));

      if (isSure) {
        start(journey.id, isPlus);
      }
    } else {
      navigation.navigate('Offer', { feature: 'journeys', trigger: 'feature' });
    }
  }, [isPlus, journey, navigation, other, status]);

  return (
    <ActionButton
      onPress={handlePress}
      title={title}
    />
  );
};
