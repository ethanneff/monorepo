import { useMemo } from 'react';
import { useStretch } from '@/store/store';
import { getWaiting } from './getWaiting';

/** The day of this person's journey that waits for Oddquest+, if one does. */
export const useWaiting = (isPlus: boolean) => {
  const choices = useStretch((state) => state.choices);
  const entries = useStretch((state) => state.entries);
  const journey = useStretch((state) => state.journey);
  const seed = useStretch((state) => state.seed);

  return useMemo(
    () => getWaiting({ choices, entries, journey, seed }, isPlus),
    [choices, entries, isPlus, journey, seed],
  );
};
