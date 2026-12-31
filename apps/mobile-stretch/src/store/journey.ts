import { getJourney } from '@/challenges/journeys';
import { challenges, getChallenge } from '@/challenges/library';
import { getRestStart, isPossible } from '@/challenges/pickPool';
import { type Challenge } from '@/challenges/types';
import { type Entry } from '@/types';
import { getJourneyId } from './getJourneyId';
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

/** Whether it asks for a special trip or for money. */
const isAway = ({ cost, trip }: Challenge): boolean =>
  trip === true || cost === 'small';

const isDayPick = ({ source }: Entry): boolean =>
  source === 'daily' || source === 'journey';

/**
What was done on the days of a journey since it last ended, in order. Leaving it
for another one keeps its place. A day whose memory was deleted counts, until
something else is there for the same day.
*/
export const getDaysDone = (
  id: string,
  { entries, journey }: Pick<Run, 'entries' | 'journey'>,
): Entry[] => {
  const picks = Object.values(entries).filter((entry) => isDayPick(entry));
  const kept = new Set(
    picks
      .filter(
        ({ deletedAt, status }) =>
          deletedAt === undefined && status !== 'swapped',
      )
      .map(({ day }) => day),
  );
  const start = journey?.id === id ? journey.startedOn : undefined;
  const isNow = ({ day }: Entry): boolean =>
    start !== undefined && day >= start;
  const belongs = (entry: Entry): boolean =>
    (entry.journeyId === undefined && isNow(entry)) ||
    getJourneyId(entry, entries) === id;
  const done = picks
    .filter(
      (entry) =>
        entry.source === 'journey' &&
        entry.status === 'done' &&
        belongs(entry) &&
        (entry.deletedAt === undefined || !kept.has(entry.day)),
    )
    .sort((a, b) => a.day.localeCompare(b.day))
    // Yesterday's can be saved after today's, when both were the same step.
    .filter(({ challengeId, finishedAt = 0 }, index, all) => {
      const next = all.at(index + 1);

      return (
        next?.challengeId !== challengeId ||
        finishedAt <= (next.finishedAt ?? 0)
      );
    });
  const before = done.filter((entry) => !isNow(entry));
  // Those of each time it was finished are over.
  const ended =
    before.length - (before.length % (getJourney(id)?.days.length ?? 1));

  return [...before.slice(ended), ...done.filter((entry) => isNow(entry))];
};

/**
Whether the free plan has a day of this journey left. It has the first days of
one, also when that one was stopped in between.
*/
export const hasFreeDay = (id: string, entries: Run['entries']): boolean => {
  const done = Object.values(entries).filter(
    ({ source, status }) => source === 'journey' && status === 'done',
  );

  // One that was deleted and done again on its day is one day.
  return (
    new Set(done.map(({ day }) => day)).size < FREE_DAYS &&
    done.every((entry) => (getJourneyId(entry, entries) ?? id) === id)
  );
};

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

/** The endings of one journey that someone can do, starting with this one. */
const getEndings = (
  first: Challenge,
  choices: StretchState['choices'],
): Challenge[] =>
  [
    first,
    ...challenges.filter(
      ({ arrival, id }) => arrival === first.arrival && id !== first.id,
    ),
  ].filter((challenge) => isPossible(challenge, choices));

/**
What a journey's last day is swapped for: another of its endings. It is nothing
for any other day, and once all of them were swapped away.
*/
export const getOtherEnding = (
  { choices, entries }: Pick<Run, 'choices' | 'entries'>,
  { challengeId, day, source }: Pick<Entry, 'challengeId' | 'day' | 'source'>,
): string | undefined => {
  const old = getChallenge(challengeId);

  if (source !== 'journey' || old?.arrival === undefined) {
    return undefined;
  }

  const seen = new Set(
    Object.values(entries)
      .filter((entry) => entry.day === day)
      .map((entry) => entry.challengeId),
  );

  return getEndings(old, choices).find(({ id }) => !seen.has(id))?.id;
};

/**
A journey's days for this person. The days behind them are what they did, also
in a journey they left. A day ahead that they can't do, or did lately, becomes
another that is no bolder, and always the same one for them: one that fits the
journey when there is one, or else one of its category. A special trip or a cost
comes last. The last day is always one of the journey's own endings. Someone who
leaves out needing others gets the days that were written for that.
*/
export const getJourneyPlan = (
  journeyId: string,
  { choices, entries, journey, seed }: Run,
): Plan => {
  const found = getJourney(journeyId);
  const original = found?.days ?? [];
  const alone = choices.exclusions.includes('company')
    ? found?.alone
    : undefined;
  const planned = alone?.days ?? original;
  const behind = getDaysDone(journeyId, { entries, journey }).map(
    ({ challengeId }) => challengeId,
  );
  const resting = getResting(Object.values(entries));
  const taken = new Set([...behind, ...original, ...planned]);
  const fitting = new Set([
    ...(found?.spares ?? []),
    ...(found?.alone?.days ?? []),
  ]);
  const places = new Map<string, number>();
  let renewed = 0;

  // Summing twice gives each person an order of their own.
  const getPlace = ({ id }: Challenge): number => {
    const place = places.get(id) ?? getSum(String(getSum(`${seed} ${id}`)));

    places.set(id, place);

    return place;
  };

  const isFitting = ({ id }: Challenge): boolean => fitting.has(id);

  const isResting = ({ id }: Challenge): boolean => resting.has(id);

  const findOthers = ({ comfort }: Challenge): Challenge[] =>
    challenges.filter(
      (challenge) =>
        challenge.comfort <= comfort &&
        challenge.arrival === undefined &&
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
          !isPlayable ||
          (!isResting(challenge) &&
            (isFitting(challenge) || !isOther(challenge))),
      )
      .sort(
        (a, b) =>
          Number(isAway(a)) - Number(isAway(b)) ||
          Number(isResting(a)) - Number(isResting(b)) ||
          Number(isFitting(b)) - Number(isFitting(a)) ||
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

  const arrive = (old: Challenge): string => {
    const endings = getEndings(old, choices);
    const pick = endings.find((ending) => !isResting(ending)) ?? endings.at(0);

    if (!pick) {
      return replace(old);
    }

    renewed += pick.id !== old.id && isPossible(old, choices) ? 1 : 0;

    return pick.id;
  };

  const ahead = planned.slice(behind.length).map((id) => {
    const challenge = getChallenge(id);

    if (
      !challenge ||
      (isPossible(challenge, choices) && !isResting(challenge))
    ) {
      return id;
    }

    return challenge.arrival === undefined
      ? replace(challenge)
      : arrive(challenge);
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
  const done = getDaysDone(journey.id, state).length;

  return {
    challengeId: isPlus || done < FREE_DAYS ? days.at(done) : undefined,
    done,
    isFinished: done >= days.length,
  };
};
