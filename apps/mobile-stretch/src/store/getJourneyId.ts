import { findJourney } from '@/challenges/journeys';
import { type Entry } from '@/types';
import { type StretchState } from './types';

/**
The journey a day was of. The account forgets that when its memory is deleted,
so on another phone the days around it tell, or else the challenge.
*/
export const getJourneyId = (
  { challengeId, day, journeyId }: Entry,
  entries: StretchState['entries'],
): string | undefined => {
  if (journeyId !== undefined) {
    return journeyId;
  }

  const known = Object.values(entries)
    .filter((entry) => entry.source === 'journey' && entry.journeyId)
    .sort((a, b) => a.day.localeCompare(b.day));
  const before = known.findLast((entry) => entry.day <= day)?.journeyId;
  const after = known.find((entry) => entry.day >= day)?.journeyId;

  return before === after && before !== undefined
    ? before
    : (findJourney(challengeId)?.id ?? before ?? after);
};
