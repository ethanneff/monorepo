import { type ReactNode, useEffect } from 'react';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { isKeptOut, refreshAge, useAge } from './age';
import { AgePage } from './AgePage';

type Properties = { readonly children: ReactNode };

/**
Opens the app at once and asks about age behind it, so nobody waits. Only an
answer that keeps someone out takes the app's place.
*/
export const AgeGate = ({ children }: Properties) => {
  const { answer } = useAge();

  useEffect(() => {
    void refreshAge();

    // They may come back from correcting it.
    const front = AppState.addEventListener('change', (state) => {
      if (state === 'active' && isKeptOut(useAge.getState().answer)) {
        void refreshAge();
      }
    });

    return () => {
      front.remove();
    };
  }, []);

  return isKeptOut(answer) ? (
    <SafeAreaProvider>
      <AgePage answer={answer} />
    </SafeAreaProvider>
  ) : (
    children
  );
};
