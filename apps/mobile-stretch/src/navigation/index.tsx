import { createStaticNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { config } from '@/config';
import { HomeScreen } from '@/navigation/screens/Home';
import { ProfileScreen } from '@/navigation/screens/Profile';
import { ServicesScreen } from '@/navigation/screens/Services';

const RootStack = createNativeStackNavigator({
  screens: {
    Home: HomeScreen,
    Profile: ProfileScreen,
    ...(config.environment !== 'production' && { Services: ServicesScreen }),
  },
});

export const Navigation = createStaticNavigation(RootStack);
