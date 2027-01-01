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

  if (journey && journey.id !== journeyId) {
    return title;
  }

  const done = getDaysDone(journeyId, { entries, journey });

  // The store ends a journey with its last day. One that was stopped has days left.
  if (!journey && status === 'done' && done.length === 0) {
    return `You finished ${title}`;
  }

  const others = done.filter((entry) => entry.id !== id).length;

  return `Day ${others + 1} of ${title}`;
};
