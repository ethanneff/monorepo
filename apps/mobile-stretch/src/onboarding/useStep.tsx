import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';
import { track } from '@/analytics';
import { getStartState, onboardingRoutes } from '@/navigation/getStartState';
import { useAppNavigation } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { type OnboardingStep } from '@/store/types';

/**
Remembers the step on screen, also after going back to it, so the app opens
there again. Leaves for Today once the first visit is over, which it is when the
days of someone who signed in arrive late. Returns what moves on to the next step.
*/
export const useStep = (step: Exclude<OnboardingStep, 'offer'>) => {
  const navigation = useAppNavigation();
  const isOver = useStretch(
    ({ onboarding }) => onboarding.finishedAt !== undefined,
  );

  useFocusEffect(
    useCallback(() => {
      if (isOver) {
        navigation.reset(getStartState());
      } else {
        useStretch.getState().actions.goToStep(step);
      }
    }, [isOver, navigation, step]),
  );

  return useCallback(() => {
    // A second quick tap comes before the screen changes.
    if (!navigation.isFocused()) {
      return;
    }

    const index = onboardingRoutes.findIndex((route) => route.step === step);
    const next = onboardingRoutes[index + 1];

    track('onboarding_step_finished', { step });
    useStretch.getState().actions.goToStep(next.step);

    if (next.name === 'Offer') {
      navigation.navigate(next.name, next.params);
    } else {
      navigation.navigate(next.name);
    }
  }, [navigation, step]);
};
