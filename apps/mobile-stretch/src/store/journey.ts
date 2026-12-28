import { getJourney } from '@/challenges/journeys';
import { challenges, getChallenge } from '@/challenges/library';
import { getRestStart, isPossible } from '@/challenges/pickPool';
import { type Challenge } from '@/challenges/types';
import { type Entry } from '@/types';
import { getSum } from './getSum';
import { type StretchState } from './types';

const FREE_DAYS = 3;

type Plan = {
  /** How many days were changed for what someone left out or doesn't have. */
  adapted: number;
  days: string[];
  /** How many days ahead were changed because they were done lately. */
  renewed: number;
};

type Progress = {
  /** The next day's challenge, or nothing when the plan or journey ends. */
  challengeId?: string;
  /** How many of its days are done. */
  done: number;
  isFinished: boolean;
};

type Run = Pick<StretchState, 'choices' | 'entries' | 'journey' | 'seed'>;

/** What was done on the days of the journey under way, in order. */
const getDaysDone = ({ entries, journey }: Omit<Run, 'choices' | 'seed'>) =>
  journey === undefined
    ? []
    : Object.values(entries)
        .filter(
          // Days from before entries said which journey they belong to count too.
          ({ day, journeyId = journey.id, source, status }) =>
            source === 'journey' &&
            status === 'done' &&
            journeyId === journey.id &&
            day >= journey.startedOn,
        )
        .sort((a, b) => a.day.localeCompare(b.day))
        .map(({ challengeId }) => challengeId);

/**
What was finished within the rest of a challenge. It counts back from the last
day something was done, so tomorrow's day stays what the app said it would be.
*/
const getResting = (entries: Entry[]): Set<string> => {
  const done = entries.filter(({ status }) => status === 'done');
  const last = done
    .map(({ day }) => day)
    .sort((a, b) => b.localeCompare(a))
    .at(0);
  const start = last === undefined ? '' : getRestStart(last);

  return new Set(
    done
      .filter(({ day }) => day >= start)
      .map(({ challengeId }) => challengeId),
  );
};

/**
A journey's days for this person. The days behind them are what they did. A day
ahead that they can't do, or did lately, becomes another of its category that is
no bolder, and always the same one for them.
*/
export const getJourneyPlan = (
  journeyId: string,
  { choices, entries, journey, seed }: Run,
): Plan => {
  const original = getJourney(journeyId)?.days ?? [];
  const behind =
    journey?.id === journeyId ? getDaysDone({ entries, journey }) : [];
  const resting = getResting(Object.values(entries));
  const taken = new Set([...behind, ...original]);
  const places = new Map<string, number>();
  let renewed = 0;

  // Summing twice gives each person an order of their own.
  const getPlace = ({ id }: Challenge): number => {
    const place = places.get(id) ?? getSum(String(getSum(`${seed} ${id}`)));

    places.set(id, place);

    return place;
  };

  const isResting = ({ id }: Challenge): boolean => resting.has(id);

  const findOthers = ({ comfort }: Challenge): Challenge[] =>
    challenges.filter(
      (challenge) =>
        challenge.comfort <= comfort &&
        challenge.seasons === undefined &&
        !taken.has(challenge.id) &&
        isPossible(challenge, choices),
    );

  const replace = (old: Challenge): string => {
    const isPlayable = isPossible(old, choices);
    const isOther = ({ category }: Challenge): boolean =>
      category !== old.category;
    const pick = findOthers(old)
      .filter(
        (challenge) =>
          !isPlayable || !(isOther(challenge) || isResting(challenge)),
      )
      .sort(
        (a, b) =>
          Number(isResting(a)) - Number(isResting(b)) ||
          Number(isOther(a)) - Number(isOther(b)) ||
          b.comfort - a.comfort ||
          getPlace(a) - getPlace(b),
      )
      .at(0);

    if (!pick) {
      return old.id;
    }

    taken.add(pick.id);
    renewed += isPlayable ? 1 : 0;

    return pick.id;
  };

  const ahead = original.slice(behind.length).map((id) => {
    const challenge = getChallenge(id);

    return challenge &&
      (isResting(challenge) || !isPossible(challenge, choices))
      ? replace(challenge)
      : id;
  });

  return {
    adapted: original.filter((id) => {
      const challenge = getChallenge(id);

      return challenge && !isPossible(challenge, choices);
    }).length,
    days: [...behind, ...ahead],
    renewed,
  };
};

/** Days move on when one is done, so a missed day is not lost. */
export const getProgress = (state: Run, isPlus: boolean): Progress => {
  const { journey } = state;

  if (!journey) {
    return { done: 0, isFinished: true };
  }

  const { days } = getJourneyPlan(journey.id, state);
  const done = getDaysDone(state).length;

  return {
    challengeId: isPlus || done < FREE_DAYS ? days.at(done) : undefined,
    done,
    isFinished: done >= days.length,
  };
};
