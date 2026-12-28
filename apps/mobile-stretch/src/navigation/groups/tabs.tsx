import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Icon, type IconName } from '@shared/components';
import { MemoriesScreen } from '@/memories/Memories';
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

const Tabs = createBottomTabNavigator({
  screenOptions: ({ theme }) => ({
    headerShown: false,
    tabBarInactiveTintColor:
      palette[theme.dark ? 'dark' : 'light'].mutedForeground,
  }),
  screens: {
    Today: {
      options: { tabBarIcon: makeIcon('white-balance-sunny') },
      screen: TodayScreen,
    },
    // eslint-disable-next-line perfectionist/sort-objects -- the order on screen
    Memories: {
      options: { tabBarIcon: makeIcon('image-multiple-outline') },
      screen: MemoriesScreen,
    },
    You: {
      options: { tabBarIcon: makeIcon('account-outline') },
      screen: YouScreen,
    },
  },
});

export const tabScreens = {
  Tabs: { options: { headerShown: false }, screen: Tabs },
};
