import '@expo/metro-runtime';
import { configureTheme, gestureHandler } from '@shared/components';
import { registerRootComponent } from 'expo';
import { enableFreeze } from 'react-native-screens';
import { App } from './src/App';
import { services } from './src/services';
import { followPhoneOnFirstLaunch, fonts, palette } from './src/theme';

enableFreeze(true);
gestureHandler();
configureTheme(palette, { fonts });
followPhoneOnFirstLaunch();
services.start();
registerRootComponent(App);
