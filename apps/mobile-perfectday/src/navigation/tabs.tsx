import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Icon, type IconName } from '@shared/components';
import { Platform } from 'react-native';
import { MyDayScreen } from '@/day/MyDay';
import { palette } from '@/theme';
import { TodayScreen } from '@/today/Today';
import { YouScreen } from '@/you/You';

const { card, foreground, mutedForeground } = palette.light;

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
  screenOptions: ({ route }) => ({
    headerShown: false,
    // An iPhone names its tabs by itself. Android would read out the icon.
    ...(Platform.OS === 'android' && {
      tabBarAccessibilityLabel: route.name,
    }),
    tabBarActiveTintColor: foreground,
    tabBarInactiveTintColor: mutedForeground,
    tabBarLabelStyle: { fontFamily: 'Figtree', fontSize: 12 },
    tabBarStyle: { backgroundColor: card },
  }),
  screens: {
    Today: {
      options: { tabBarIcon: makeIcon('white-balance-sunny') },
      screen: TodayScreen,
    },
    // eslint-disable-next-line perfectionist/sort-objects -- the order on screen
    'My day': {
      options: { tabBarIcon: makeIcon('format-list-checks') },
      screen: MyDayScreen,
    },
    You: {
      options: { tabBarIcon: makeIcon('account-circle-outline') },
      screen: YouScreen,
    },
  },
});
