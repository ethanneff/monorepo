import { useMemo } from 'react';
import { useStretch } from '@/store/store';
import { getLeftOpen, type LeftOpen } from './getLeftOpen';

export const useLeftOpen = (time: number): LeftOpen | undefined => {
  const drafts = useStretch((state) => state.drafts);
  const entries = useStretch((state) => state.entries);

  return useMemo(
    () => getLeftOpen({ drafts, entries }, time),
    [drafts, entries, time],
  );
};
