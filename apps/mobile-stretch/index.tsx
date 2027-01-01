import '@expo/metro-runtime';
import { configureTheme, gestureHandler } from '@shared/components';
import { registerRootComponent } from 'expo';
import { preventAutoHideAsync } from 'expo-splash-screen';
import { enableFreeze } from 'react-native-screens';
import { startAnalytics } from './src/analytics';
import { App } from './src/App';
import { services } from './src/services';
import { followPhoneOnFirstLaunch, fonts, palette } from './src/theme';

// Navigation hides it once the first screen is there.
void preventAutoHideAsync();
enableFreeze(true);
gestureHandler();
configureTheme(palette, { fonts });
followPhoneOnFirstLaunch();
startAnalytics();
services.start();
registerRootComponent(App);
