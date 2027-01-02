import {
  createStaticNavigation,
  DefaultTheme,
  type Theme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { hide } from 'expo-splash-screen';
import { useMemo } from 'react';
import { BlockScreen } from '@/blocks/Block';
import { EditBlockScreen } from '@/blocks/EditBlock';
import { EditStepScreen } from '@/blocks/EditStep';
import { MakeBlockScreen } from '@/blocks/MakeBlock';
import { NextBlockScreen } from '@/blocks/NextBlock';
import { ReadyBlockScreen } from '@/blocks/ReadyBlock';
import { FirstVisitScreen } from '@/onboarding/FirstVisit';
import { ReviewScreen } from '@/review/Review';
import { ReviewBlockScreen } from '@/review/ReviewBlock';
import { ME } from '@/store/state';
import { useDay } from '@/store/store';
import { palette } from '@/theme';
import { DoneScreen } from '@/today/Done';
import { DeleteAllScreen } from '@/you/DeleteAll';
import { SignInScreen } from '@/you/SignIn';
import { Tabs } from './tabs';

const { background, card, foreground } = palette.light;

const isBare = { headerShown: false } as const;

const Stack = createNativeStackNavigator({
  screenOptions: {
    headerBackButtonDisplayMode: 'minimal',
    headerShadowVisible: false,
    headerStyle: { backgroundColor: background },
    headerTintColor: foreground,
    title: '',
  },
  screens: {
    Block: BlockScreen,
    DeleteAll: DeleteAllScreen,
    Done: { options: isBare, screen: DoneScreen },
    EditBlock: EditBlockScreen,
    EditStep: EditStepScreen,
    FirstVisit: { options: isBare, screen: FirstVisitScreen },
    MakeBlock: MakeBlockScreen,
    NextBlock: NextBlockScreen,
    ReadyBlock: ReadyBlockScreen,
    Review: ReviewScreen,
    ReviewBlock: ReviewBlockScreen,
    SignIn: SignInScreen,
    Tabs: { options: isBare, screen: Tabs },
  },
});

const StaticNavigation = createStaticNavigation(Stack);

const theme: Theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background, card, text: foreground },
};

export const Navigation = () => {
  // Only the first one counts, so finishing the first visit moves by itself.
  const start = useMemo(
    () => ({
      routes: [
        {
          name: Object.hasOwn(useDay.getState().profiles, ME)
            ? 'Tabs'
            : 'FirstVisit',
        },
      ],
    }),
    [],
  );

  return (
    <StaticNavigation
      initialState={start}
      onReady={hide}
      theme={theme}
    />
  );
};
