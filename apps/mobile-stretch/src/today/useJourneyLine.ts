import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { getJourneyLine } from './getJourneyLine';

/** Which day of a journey a challenge is, if it is one. */
export const useJourneyLine = (entry?: Entry): string | undefined => {
  const entries = useStretch((state) => state.entries);
  const journey = useStretch((state) => state.journey);

  return entry && getJourneyLine({ entries, journey }, entry);
};
