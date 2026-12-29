import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Icon, type IconName } from '@shared/components';
import { type ComponentProps } from 'react';
import { Platform } from 'react-native';
import { MemoriesScreen } from '@/memories/Memories';
import { palette } from '@/theme';
import { TodayScreen } from '@/today/Today';
import { icons } from '@/ui/icons';
import { YouScreen } from '@/you/You';
import { TabLabel } from '../TabLabel';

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

const renderLabel = ({ children, color }: ComponentProps<typeof TabLabel>) => (
  <TabLabel color={color}>{children}</TabLabel>
);

const Tabs = createBottomTabNavigator({
  screenOptions: ({ route, theme }) => ({
    headerShown: false,
    tabBarInactiveTintColor:
      palette[theme.dark ? 'dark' : 'light'].mutedForeground,
    // An iPhone names its tabs by itself, and shows a held label larger.
    ...(Platform.OS === 'android' && {
      tabBarAccessibilityLabel: route.name,
      tabBarLabel: renderLabel,
    }),
  }),
  screens: {
    Today: {
      options: { tabBarIcon: makeIcon(icons.today) },
      screen: TodayScreen,
    },
    // eslint-disable-next-line perfectionist/sort-objects -- the order on screen
    Memories: {
      options: { tabBarIcon: makeIcon(icons.memories) },
      screen: MemoriesScreen,
    },
    You: {
      options: { tabBarIcon: makeIcon(icons.account) },
      screen: YouScreen,
    },
  },
});

export const tabScreens = {
  Tabs: { options: { headerShown: false }, screen: Tabs },
};
