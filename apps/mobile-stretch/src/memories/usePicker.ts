import { useCallback, useRef } from 'react';
import { usePageProblem } from '@/ui/usePageProblem';
import { type PhotoSource, pickPhoto } from './pickPhoto';

type Problem = 'cameraDenied' | PhotoSource;

export const pickerProblems: Record<Problem, string> = {
  camera: 'The camera didn’t open. You can choose a photo instead.',
  cameraDenied: 'Oddquest isn’t allowed to use the camera.',
  library: 'Your photos didn’t open. Try once more.',
};

/** True for either kind, because the app doesn't keep which one it was. */
export const REMOVAL =
  'A photo you took in Oddquest is gone for good. One you chose stays in your phone’s photos.';

/** Lets someone take or choose a photo for a day, and says when neither opened. */
export const usePicker = (
  onPicked: (uri: string, source: PhotoSource) => void,
  entryId?: string,
) => {
  const { clearProblem, problem, showProblem } = usePageProblem<Problem>();
  const isPickingRef = useRef(false);

  const finish = useCallback(() => {
    isPickingRef.current = false;
  }, []);

  const pick = useCallback(
    async (source: PhotoSource) => {
      // A second quick tap would open the picker twice.
      if (isPickingRef.current) {
        return;
      }

      isPickingRef.current = true;
      clearProblem();

      const picked = await pickPhoto(source, entryId);

      finish();

      if (picked.status === 'done') {
        onPicked(picked.uri, source);
      } else if (picked.status !== 'cancelled') {
        showProblem(picked.status);
      }
    },
    [clearProblem, entryId, finish, onPicked, showProblem],
  );

  const take = useCallback(() => {
    void pick('camera');
  }, [pick]);

  const choose = useCallback(() => {
    void pick('library');
  }, [pick]);

  return { choose, problem, take };
};
