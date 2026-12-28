import { useCallback, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { type PhotoSource, pickPhoto } from '@/memories/pickPhoto';

/** A photo to save with the day. */
export const usePhoto = () => {
  const [uri, setUri] = useState<string>();
  const [problem, setProblem] = useState<'cameraDenied' | PhotoSource>();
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

      const picked = await pickPhoto(source);

      finish();

      if (picked.status === 'done') {
        setUri(picked.uri);
        AccessibilityInfo.announceForAccessibility('Photo added');
      } else if (picked.status !== 'cancelled') {
        setProblem(picked.status);
      }
    },
    [finish],
  );

  const take = useCallback(() => {
    void pick('camera');
  }, [pick]);

  const choose = useCallback(() => {
    void pick('library');
  }, [pick]);

  const remove = useCallback(() => {
    setUri(undefined);
    AccessibilityInfo.announceForAccessibility('Photo removed');
  }, []);

  return { choose, problem, remove, take, uri };
};
