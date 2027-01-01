import { useCallback, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { type PhotoSource } from '@/memories/pickPhoto';
import { REMOVAL, usePicker } from '@/memories/usePicker';
import { findDraft } from '@/store/entries';
import { getPhotoUri } from '@/store/photos';
import { useStretch } from '@/store/store';
import { confirm } from '@/ui/confirm';
import { usePageProblem } from '@/ui/usePageProblem';

/** The photo of a day that is not saved yet. It is kept as soon as it is picked. */
export const usePhoto = (entryId: string) => {
  // Saving the day empties the draft, and the photo stays while the screen leaves.
  const [name, setName] = useState(
    () => findDraft(useStretch.getState(), entryId)?.photo,
  );
  const {
    clearProblem,
    problem: failure,
    showProblem,
  } = usePageProblem<'notKept'>();
  /** Not known for a photo from before this screen opened. */
  const sourceRef = useRef<PhotoSource>(undefined);

  const handlePicked = useCallback(
    (picked: string, source: PhotoSource) => {
      const { actions } = useStretch.getState();
      const result = actions.saveDraft(entryId, { photo: picked });

      if (result !== 'done') {
        showProblem('notKept');

        return;
      }

      clearProblem();

      sourceRef.current = source;
      setName(findDraft(useStretch.getState(), entryId)?.photo);
      AccessibilityInfo.announceForAccessibility('Photo added');
    },
    [clearProblem, entryId, showProblem],
  );

  const { choose, problem, take } = usePicker(handlePicked, entryId);

  const remove = useCallback(async () => {
    // The original of a chosen one stays in the phone's photos.
    const isSure =
      sourceRef.current === 'library' ||
      (await confirm({
        action: 'Remove',
        detail: REMOVAL,
        isDestructive: true,
        keep: 'Keep photo',
        title: 'Remove this photo?',
      }));

    if (!isSure) {
      return;
    }

    useStretch.getState().actions.saveDraft(entryId, { photo: undefined });
    setName(undefined);
    AccessibilityInfo.announceForAccessibility('Photo removed');
  }, [entryId]);

  return {
    choose,
    problem: problem ?? failure,
    remove,
    take,
    uri: name === undefined ? undefined : getPhotoUri(name),
  };
};
