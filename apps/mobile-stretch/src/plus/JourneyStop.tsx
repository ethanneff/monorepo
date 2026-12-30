import { useCallback } from 'react';
import { AccessibilityInfo } from 'react-native';
import { type Journey } from '@/challenges/journeys';
import { hasFreeDay } from '@/store/journey';
import { useStretch } from '@/store/store';
import { ActionButton } from '@/ui/ActionButton';
import { confirm } from '@/ui/confirm';
import { getStopQuestion } from './journeyCopy';

type Properties = {
  readonly done: number;
  readonly isPlus: boolean;
  readonly journey: Journey;
};

/** The way out of the journey under way, back to ordinary days. */
export const JourneyStop = ({
  done,
  isPlus,
  journey: { id, title },
}: Properties) => {
  const handlePress = useCallback(async () => {
    const { actions, entries } = useStretch.getState();
    const canReturn = isPlus || hasFreeDay(id, entries);

    if (!(await confirm(getStopQuestion({ canReturn, done, title })))) {
      return;
    }

    actions.stopJourney();
    AccessibilityInfo.announceForAccessibility(
      'Journey stopped. Today’s challenge stays.',
    );
  }, [done, id, isPlus, title]);

  return (
    <ActionButton
      kind="quiet"
      onPress={handlePress}
      title="Stop this journey"
    />
  );
};
