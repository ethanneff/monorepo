import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStaticNavigation } from '@react-navigation/native';
import { config } from '@/config';
import { HomeScreen } from '@/navigation/screens/Home';
import { ProfileScreen } from '@/navigation/screens/Profile';
import { ServicesScreen } from '@/navigation/screens/Services';

const TabNavigator = createBottomTabNavigator({
  screenOptions: () => ({
    headerShown: false,
    tabBarActiveTintColor: '#007AFF',
    tabBarInactiveTintColor: 'gray',
  }),
  screens: {
    Home: HomeScreen,
    Profile: ProfileScreen,
    ...(config.environment !== 'production' && { Services: ServicesScreen }),
  },
});

export const Navigation = createStaticNavigation(TabNavigator);
