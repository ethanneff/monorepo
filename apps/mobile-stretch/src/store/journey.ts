import { getJourney } from '@/challenges/journeys';
import { challenges, getChallenge } from '@/challenges/library';
import { type Challenge, type Choices } from '@/challenges/types';
import { getSum } from './getSum';
import { type StretchState } from './types';

const FREE_DAYS = 3;

type Plan = {
  /** How many days differ from the journey as it was written. */
  adapted: number;
  days: string[];
};

type Progress = {
  /** The next day's challenge, or nothing when the plan or journey ends. */
  challengeId?: string;
  isFinished: boolean;
};

/**
A journey's days for this person. A day with something they left out becomes a
challenge of its category that is no bolder, and always the same one for them.
*/
export const getJourneyPlan = (
  journeyId: string,
  { exclusions }: Pick<Choices, 'exclusions'>,
  seed: string,
): Plan => {
  const original = getJourney(journeyId)?.days ?? [];
  const taken = new Set(original);

  const fits = (challenge: Challenge): boolean =>
    challenge.exclusions.every((tag) => !exclusions.includes(tag));

  // Summing twice gives each person an order of their own.
  const getPlace = ({ id }: Challenge): number =>
    getSum(String(getSum(`${seed} ${id}`)));

  const replace = ({ category, comfort }: Challenge): string | undefined => {
    const pick = challenges
      .filter(
        (challenge) =>
          challenge.category === category &&
          challenge.comfort <= comfort &&
          challenge.season === undefined &&
          !taken.has(challenge.id) &&
          fits(challenge),
      )
      .sort((a, b) => b.comfort - a.comfort || getPlace(a) - getPlace(b))
      .at(0);

    if (pick) {
      taken.add(pick.id);
    }

    return pick?.id;
  };

  const days = original.flatMap((id) => {
    const challenge = getChallenge(id);

    return challenge && !fits(challenge) ? (replace(challenge) ?? []) : id;
  });

  return {
    adapted: original.filter((id) => !days.includes(id)).length,
    days,
  };
};

/** Days move on when one is done, so a missed day is not lost. */
export const getProgress = (
  {
    choices,
    entries,
    journey,
    seed,
  }: Pick<StretchState, 'choices' | 'entries' | 'journey' | 'seed'>,
  isPlus: boolean,
): Progress => {
  if (!journey) {
    return { isFinished: true };
  }

  const { days } = getJourneyPlan(journey.id, choices, seed);
  // Days from before entries said which journey they belong to count too.
  const done = Object.values(entries).filter(
    ({ day, journeyId = journey.id, source, status }) =>
      source === 'journey' &&
      status === 'done' &&
      journeyId === journey.id &&
      day >= journey.startedOn,
  ).length;

  return {
    challengeId: isPlus || done < FREE_DAYS ? days.at(done) : undefined,
    isFinished: done >= days.length,
  };
};
