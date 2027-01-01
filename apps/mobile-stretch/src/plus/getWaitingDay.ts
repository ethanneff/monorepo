import { getJourney } from '@/challenges/journeys';
import { getChallenge } from '@/challenges/library';
import { type Challenge } from '@/challenges/types';
import { getProgress } from '@/store/journey';
import { type StretchState } from '@/store/types';

export type WaitingDay = {
  challenge: Challenge;
  day: number;
  id: string;
  /** Of the journey, such as "30 Days of Courage". */
  title: string;
};

/** The day of a journey that waits for Oddquest+, for someone without it. */
export const getWaitingDay = (
  state: Pick<StretchState, 'choices' | 'entries' | 'journey' | 'seed'>,
): undefined | WaitingDay => {
  const journey = state.journey && getJourney(state.journey.id);

  if (!journey || getProgress(state, false).challengeId !== undefined) {
    return undefined;
  }

  const { challengeId = '', done } = getProgress(state, true);
  const challenge = getChallenge(challengeId);

  return (
    challenge && {
      challenge,
      day: done + 1,
      id: journey.id,
      title: journey.title,
    }
  );
};
