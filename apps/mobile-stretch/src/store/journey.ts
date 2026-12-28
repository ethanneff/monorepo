import { getJourney } from '@/challenges/journeys';
import { type StretchState } from './types';

const FREE_DAYS = 3;

type Progress = {
  /** The next day's challenge, or nothing when the plan or journey ends. */
  challengeId?: string;
  isFinished: boolean;
};

/** Days move on when one is done, so a missed day is not lost. */
export const getProgress = (
  { entries, journey }: Pick<StretchState, 'entries' | 'journey'>,
  isPlus: boolean,
): Progress => {
  const days = (journey && getJourney(journey.id)?.days) ?? [];
  const done = Object.values(entries).filter(
    ({ day, source, status }) =>
      source === 'journey' &&
      status === 'done' &&
      day >= (journey?.startedOn ?? ''),
  ).length;

  return {
    challengeId: isPlus || done < FREE_DAYS ? days.at(done) : undefined,
    isFinished: done >= days.length,
  };
};
