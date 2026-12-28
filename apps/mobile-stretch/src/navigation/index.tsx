import {
  createNavigationContainerRef,
  createStaticNavigation,
} from '@react-navigation/native';
import { hide } from 'expo-splash-screen';
import { Fragment, useEffect, useMemo } from 'react';
import { ConfirmBox } from '@/ui/ConfirmBox';
import { followReminders } from './followReminders';
import { getStartState } from './getStartState';
import { RootStack } from './RootStack';
import { type Routes } from './routes';
import { stack } from './stack';
import { testTools } from './testTools';
import { useStretchTheme } from './useStretchTheme';

const StaticNavigation = createStaticNavigation(stack.with(RootStack));

const navigationRef = createNavigationContainerRef<Routes>();

export const Navigation = () => {
  const theme = useStretchTheme();
  // Only the first one counts, so a finished step never moves the screen.
  const startState = useMemo(() => getStartState(), []);

  useEffect(() => followReminders(navigationRef), []);
  useEffect(() => testTools?.listenForLinks(navigationRef), []);

  return (
    <Fragment>
      <StaticNavigation
        initialState={startState}
        onReady={hide}
        ref={navigationRef}
        theme={theme}
      />
      <ConfirmBox />
    </Fragment>
  );
};
