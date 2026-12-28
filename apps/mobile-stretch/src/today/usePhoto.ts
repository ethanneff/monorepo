import { useCallback, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { usePicker } from '@/memories/usePicker';

/** A photo to save with the day. */
export const usePhoto = () => {
  const [uri, setUri] = useState<string>();

  const handlePicked = useCallback((picked: string) => {
    setUri(picked);
    AccessibilityInfo.announceForAccessibility('Photo added');
  }, []);

  const picker = usePicker(handlePicked);

  const remove = useCallback(() => {
    setUri(undefined);
    AccessibilityInfo.announceForAccessibility('Photo removed');
  }, []);

  return { ...picker, remove, uri };
};
