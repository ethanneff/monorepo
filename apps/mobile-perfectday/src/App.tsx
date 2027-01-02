import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Navigation } from './navigation';
import { start } from './start';

const useNothing = (): number => 0;

// Metro leaves out a `require` that can never run, so the stores never get it.
const useRun = __DEV__
  ? (require('./testing/links') as typeof import('./testing/links'))
      .useTestLinks
  : useNothing;

export const App = () => {
  const run = useRun();

  useEffect(() => start(), []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider preload={false}>
        {/* eslint-disable-next-line react/style-prop-object -- its own kind of style */}
        <StatusBar style="dark" />
        <Navigation key={run} />
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
};
