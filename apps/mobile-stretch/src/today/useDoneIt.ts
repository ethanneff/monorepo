import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { useStretch } from '@/store/store';

/** Opens the questions about today's challenge. */
export const useDoneIt = (id?: string): (() => void) => {
  const navigation = useAppNavigation();

  return useCallback(() => {
    if (id === undefined) {
      return;
    }

    // Having begun keeps it open here if another phone swaps it now.
    useStretch.getState().actions.saveDraft(id, {});
    navigation.navigate('Reflect', { entryId: id });
  }, [id, navigation]);
};
