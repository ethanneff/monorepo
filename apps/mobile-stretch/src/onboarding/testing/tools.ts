import { jest } from '@jest/globals';
import {
  createNavigationContainerRef,
  createStaticNavigation,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react-native';
import { createElement } from 'react';
import { getStartState } from '@/navigation/getStartState';
import { onboardingScreens } from '@/navigation/groups/onboarding';
import { type Routes } from '@/navigation/routes';
import { useStretch } from '@/store/store';
import { type OnboardingStep } from '@/store/types';
import { Elsewhere } from './Elsewhere';

const Navigation = createStaticNavigation(
  createNativeStackNavigator({
    screens: {
      ...onboardingScreens,
      Account: Elsewhere,
      Offer: Elsewhere,
      SignIn: Elsewhere,
      Tabs: Elsewhere,
    },
  }),
);

const navigation = createNavigationContainerRef<Routes>();

const settle = async () => {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(500);
  });
};

/** Starts onboarding with nothing but what was saved. Needs fake timers. */
export const openOnboarding = async (step?: OnboardingStep) => {
  await cleanup();

  if (step) {
    useStretch.getState().actions.goToStep(step);
  }

  await render(
    createElement(Navigation, {
      initialState: getStartState(),
      ref: navigation,
    }),
  );
  await settle();
};

export const goBack = async () => {
  await act(() => {
    navigation.goBack();
  });
  await settle();
};

export const tap = async (
  role: 'button' | 'checkbox' | 'radio',
  name: RegExp | string,
) => {
  await fireEvent.press(screen.getByRole(role, { name }));
  await settle();
};

export const press = (name: string) => tap('button', name);
