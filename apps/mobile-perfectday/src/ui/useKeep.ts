import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAppNavigation } from '@/navigation/routes';

/** Saves what was typed on every way out: going back, and leaving the app. */
export const useKeep = (save: () => void): void => {
  const navigation = useAppNavigation();

  useEffect(
    () => navigation.addListener('beforeRemove', save),
    [navigation, save],
  );
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        save();
      }
    });

    return () => {
      listener.remove();
    };
  }, [save]);
};
