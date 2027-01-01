import { useTheme } from '@shared/components';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { AgeGate } from './age/AgeGate';
import { Navigation } from './navigation';
import { start } from './start';
import { UpdateGate } from './update/UpdateGate';

export const App = () => {
  const { theme } = useTheme();

  useEffect(() => start(), []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* Getting the keyboard ready held up the first screen for 0.3 seconds. */}
      <KeyboardProvider preload={false}>
        <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
        <UpdateGate>
          <AgeGate>
            <Navigation />
          </AgeGate>
        </UpdateGate>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
};
