import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { findDraft } from '@/store/entries';
import { useStretch } from '@/store/store';

/** Opens an earlier day's challenge, or its questions once "Done it" was tapped. */
export const useFinishLeftOpen = (id?: string): (() => void) => {
  const navigation = useAppNavigation();

  return useCallback(() => {
    if (id === undefined) {
      return;
    }

    const isBegun = findDraft(useStretch.getState(), id) !== undefined;

    navigation.navigate(isBegun ? 'Reflect' : 'Challenge', { entryId: id });
  }, [id, navigation]);
};
