import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Navigation } from './navigation';
import { start } from './start';

export const App = () => {
  useEffect(() => start(), []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider preload={false}>
        <Navigation />
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
};
