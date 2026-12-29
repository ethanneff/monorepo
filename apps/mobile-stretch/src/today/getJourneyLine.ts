import { getJourney } from '@/challenges/journeys';
import { getDaysDone } from '@/store/journey';
import { type StretchState } from '@/store/types';
import { type Entry } from '@/types';

/** "Day 4 of 30 Days of Courage", for a challenge that is part of a journey. */
export const getJourneyLine = (
  { entries, journey }: Pick<StretchState, 'entries' | 'journey'>,
  { id, journeyId = journey?.id, source, status }: Entry,
): string | undefined => {
  const title = journeyId && getJourney(journeyId)?.title;

  if (source !== 'journey' || !title) {
    return undefined;
  }

  // The store ends a journey with its last day.
  if (!journey) {
    return status === 'done' ? `You finished ${title}` : title;
  }

  if (journey.id !== journeyId) {
    return title;
  }

  const others = getDaysDone(journeyId, { entries, journey }).filter(
    (entry) => entry.id !== id,
  ).length;

  return `Day ${others + 1} of ${title}`;
};
