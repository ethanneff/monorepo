import {
  createNavigationContainerRef,
  createStaticNavigation,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { hide } from 'expo-splash-screen';
import { useEffect, useMemo } from 'react';
import { followReminders } from './followReminders';
import { getStartState } from './getStartState';
import { legalScreens } from './groups/legal';
import { memoriesScreens } from './groups/memories';
import { onboardingScreens } from './groups/onboarding';
import { plusScreens } from './groups/plus';
import { tabScreens } from './groups/tabs';
import { todayScreens } from './groups/today';
import { youScreens } from './groups/you';
import { type Routes } from './routes';
import { testTools } from './testTools';
import { useStretchTheme } from './useStretchTheme';

const RootStack = createNativeStackNavigator({
  screenOptions: ({ theme }) => ({
    headerBackButtonDisplayMode: 'minimal',
    headerShadowVisible: false,
    headerStyle: { backgroundColor: theme.colors.background },
  }),
  screens: {
    ...onboardingScreens,
    ...tabScreens,
    ...todayScreens,
    ...memoriesScreens,
    ...plusScreens,
    ...youScreens,
    ...legalScreens,
    ...testTools?.screens,
  },
});

const StaticNavigation = createStaticNavigation(RootStack);

const navigationRef = createNavigationContainerRef<Routes>();

export const Navigation = () => {
  const theme = useStretchTheme();
  // Only the first one counts, so a finished step never moves the screen.
  const startState = useMemo(() => getStartState(), []);

  useEffect(() => followReminders(navigationRef), []);
  useEffect(() => testTools?.listenForLinks(navigationRef), []);

  return (
    <StaticNavigation
      initialState={startState}
      onReady={hide}
      ref={navigationRef}
      theme={theme}
    />
  );
};
