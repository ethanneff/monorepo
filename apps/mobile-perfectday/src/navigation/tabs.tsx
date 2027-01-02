import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Icon, type IconName } from '@shared/components';
import { Platform } from 'react-native';
import { MyDayScreen } from '@/day/MyDay';
import { ProgressScreen } from '@/progress/Progress';
import { palette } from '@/theme';
import { TodayScreen } from '@/today/Today';
import { YouScreen } from '@/you/You';

const makeIcon = (name: IconName) => {
  const TabIcon = ({
    color,
    size,
  }: {
    readonly color: string;
    readonly size: number;
  }) => (
    <Icon
      color={color}
      name={name}
      size={size}
    />
  );

  return TabIcon;
};

export const Tabs = createBottomTabNavigator({
  screenOptions: ({ route, theme }) => ({
    headerShown: false,
    // An iPhone names its tabs by itself. Android would read out the icon.
    ...(Platform.OS === 'android' && {
      tabBarAccessibilityLabel: route.name,
    }),
    tabBarActiveTintColor: theme.colors.text,
    tabBarInactiveTintColor:
      palette[theme.dark ? 'dark' : 'light'].mutedForeground,
    tabBarLabelStyle: { fontFamily: 'Figtree', fontSize: 12 },
    tabBarStyle: { backgroundColor: theme.colors.card },
  }),
  /* eslint-disable perfectionist/sort-objects -- the order on screen */
  screens: {
    Today: {
      options: { tabBarIcon: makeIcon('white-balance-sunny') },
      screen: TodayScreen,
    },
    'My day': {
      options: { tabBarIcon: makeIcon('format-list-checks') },
      screen: MyDayScreen,
    },
    Progress: {
      options: { tabBarIcon: makeIcon('calendar-check-outline') },
      screen: ProgressScreen,
    },
    You: {
      options: { tabBarIcon: makeIcon('account-circle-outline') },
      screen: YouScreen,
    },
  },
  /* eslint-enable perfectionist/sort-objects */
});
