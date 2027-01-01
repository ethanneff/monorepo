import { getJourney } from '@/challenges/journeys';
import { getProgress } from '@/store/journey';
import { type StretchState } from '@/store/types';

/** What the way to the journeys says, so it never offers what someone has used. */
export const describeJourneys = (
  state: Pick<StretchState, 'choices' | 'entries' | 'journey' | 'seed'>,
  isPlus: boolean,
): string => {
  const { entries, journey } = state;
  const current = journey && getJourney(journey.id);

  if (current) {
    const { challengeId, done } = getProgress(state, isPlus);

    return challengeId === undefined
      ? 'See yours, and the other two'
      : `Day ${done + 1} of ${current.title} is next`;
  }

  if (isPlus) {
    return '30 days that build on each other';
  }

  return Object.values(entries).some(
    ({ source, status }) => source === 'journey' && status === 'done',
  )
    ? 'See all three'
    : 'Try the first three days of one';
};
