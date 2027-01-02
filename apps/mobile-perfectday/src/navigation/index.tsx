import {
  createNavigationContainerRef,
  createStaticNavigation,
  DefaultTheme,
  type Theme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '@shared/components';
import { hide } from 'expo-splash-screen';
import { useEffect, useMemo } from 'react';
import { BlockScreen } from '@/blocks/Block';
import { EditBlockScreen } from '@/blocks/EditBlock';
import { EditStepScreen } from '@/blocks/EditStep';
import { LibraryScreen } from '@/blocks/Library';
import { MakeBlockScreen } from '@/blocks/MakeBlock';
import { NextBlockScreen } from '@/blocks/NextBlock';
import { ReadyBlockScreen } from '@/blocks/ReadyBlock';
import { FirstVisitScreen } from '@/onboarding/FirstVisit';
import { PlusScreen } from '@/plus/Plus';
import { HistoryScreen } from '@/progress/History';
import { PastDayScreen } from '@/progress/PastDay';
import { ReviewScreen } from '@/review/Review';
import { ReviewBlockScreen } from '@/review/ReviewBlock';
import { ME } from '@/store/state';
import { useDay } from '@/store/store';
import { DoneScreen } from '@/today/Done';
import { DeleteAllScreen } from '@/you/DeleteAll';
import { SignInScreen } from '@/you/SignIn';
import { followReminders } from './followReminders';
import { type Routes } from './routes';
import { Tabs } from './tabs';

const isBare = { headerShown: false } as const;

const Stack = createNativeStackNavigator({
  screenOptions: ({ theme }) => ({
    headerBackButtonDisplayMode: 'minimal',
    headerShadowVisible: false,
    headerStyle: { backgroundColor: theme.colors.background },
    headerTintColor: theme.colors.text,
    title: '',
  }),
  screens: {
    Block: BlockScreen,
    DeleteAll: DeleteAllScreen,
    Done: { options: isBare, screen: DoneScreen },
    EditBlock: EditBlockScreen,
    EditStep: EditStepScreen,
    FirstVisit: { options: isBare, screen: FirstVisitScreen },
    History: HistoryScreen,
    Library: LibraryScreen,
    MakeBlock: MakeBlockScreen,
    NextBlock: NextBlockScreen,
    PastDay: PastDayScreen,
    Plus: PlusScreen,
    ReadyBlock: ReadyBlockScreen,
    Review: ReviewScreen,
    ReviewBlock: ReviewBlockScreen,
    SignIn: SignInScreen,
    Tabs: { options: isBare, screen: Tabs },
  },
});

const StaticNavigation = createStaticNavigation(Stack);

const navigation = createNavigationContainerRef<Routes>();

export const Navigation = () => {
  const { colors, theme: name } = useTheme();
  const theme = useMemo(
    (): Theme => ({
      ...DefaultTheme,
      colors: {
        ...DefaultTheme.colors,
        background: colors.background,
        border: colors.border,
        card: colors.card,
        text: colors.foreground,
      },
      dark: name === 'dark',
    }),
    [colors, name],
  );
  useEffect(() => followReminders(navigation), []);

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
      ref={navigation}
      theme={theme}
    />
  );
};
