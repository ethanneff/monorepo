import { useCallback, useRef, useState } from 'react';
import { type PhotoSource, pickPhoto } from './pickPhoto';

type Problem = 'cameraDenied' | PhotoSource;

export const pickerProblems: Record<Problem, string> = {
  camera: 'The camera didn’t open. You can choose a photo instead.',
  cameraDenied: 'Stretch isn’t allowed to use the camera.',
  library: 'Your photos didn’t open. Try once more.',
};

/** Lets someone take or choose a photo for a day, and says when neither opened. */
export const usePicker = (
  onPicked: (uri: string) => void,
  entryId?: string,
) => {
  const [problem, setProblem] = useState<Problem>();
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
      setProblem(undefined);

      const picked = await pickPhoto(source, entryId);

      finish();

      if (picked.status === 'done') {
        onPicked(picked.uri);
      } else if (picked.status !== 'cancelled') {
        setProblem(picked.status);
      }
    },
    [entryId, finish, onPicked],
  );

  const take = useCallback(() => {
    void pick('camera');
  }, [pick]);

  const choose = useCallback(() => {
    void pick('library');
  }, [pick]);

  return { choose, problem, take };
};
