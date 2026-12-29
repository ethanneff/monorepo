import { useCallback, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { usePicker } from '@/memories/usePicker';
import { findDraft } from '@/store/entries';
import { getPhotoUri } from '@/store/photos';
import { useStretch } from '@/store/store';

/** The photo of a day that is not saved yet. It is kept as soon as it is picked. */
export const usePhoto = (entryId: string) => {
  // Saving the day empties the draft, and the photo stays while the screen leaves.
  const [name, setName] = useState(
    () => findDraft(useStretch.getState(), entryId)?.photo,
  );
  const [hasFailed, setHasFailed] = useState(false);

  const handlePicked = useCallback(
    (picked: string) => {
      const { actions } = useStretch.getState();
      const result = actions.saveDraft(entryId, { photo: picked });

      setHasFailed(result !== 'done');

      if (result !== 'done') {
        return;
      }

      setName(findDraft(useStretch.getState(), entryId)?.photo);
      AccessibilityInfo.announceForAccessibility('Photo added');
    },
    [entryId],
  );

  const { choose, problem, take } = usePicker(handlePicked, entryId);

  const remove = useCallback(() => {
    useStretch.getState().actions.saveDraft(entryId, { photo: undefined });
    setName(undefined);
    AccessibilityInfo.announceForAccessibility('Photo removed');
  }, [entryId]);

  return {
    choose,
    problem: hasFailed && !problem ? ('notKept' as const) : problem,
    remove,
    take,
    uri: name === undefined ? undefined : getPhotoUri(name),
  };
};
