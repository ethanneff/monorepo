import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { selectToday } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';

/** Long enough to see that it was closed. Every start of a day waits for it. */
const PAUSE_MS = 250;

/**
Today's challenge. One that nobody has seen yet starts closed, and opens by
itself, because a tap to open it would be one more tap every day.
*/
export const useOpenChallenge = (
  day: string,
  isPlus: boolean,
): {
  entry: Entry | undefined;
  isOpen: boolean;
  open: (id: string) => void;
} => {
  const entry = useStretch((state) => selectToday(state, day));
  // Without this, deleting everything would start a new challenge at once.
  const isReady = useStretch(
    ({ onboarding }) => onboarding.finishedAt !== undefined,
  );
  const [openedId, setOpenedId] = useState(entry?.id);
  const id = entry?.id;
  const isOpen = id !== undefined && id === openedId;

  useFocusEffect(
    useCallback(() => {
      if (!isReady || isOpen) {
        return undefined;
      }

      if (id === undefined) {
        useStretch.getState().actions.openToday(isPlus);

        return undefined;
      }

      const timer = setTimeout(() => {
        setOpenedId(id);
      }, PAUSE_MS);

      return () => {
        clearTimeout(timer);
      };
    }, [id, isOpen, isPlus, isReady]),
  );

  return { entry, isOpen, open: setOpenedId };
};
