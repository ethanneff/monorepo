import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Navigation } from './navigation';
import { start } from './start';

// Metro leaves out a `require` that can never run, so the stores never get it.
const links = __DEV__
  ? (require('./testing/links') as typeof import('./testing/links'))
  : undefined;

export const App = () => {
  const [run, setRun] = useState(0);

  useEffect(() => start(), []);
  useEffect(
    () =>
      links?.listen(() => {
        setRun((value) => value + 1);
      }),
    [],
  );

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
