import { type Category, type Entry } from '@/types';
import { addDays } from '../rules/days';
import { challenges, getChallenge } from './library';
import { type Challenge, type Choices } from './types';

const REST_DONE = 90;
const REST_SWAPPED = 14;
const INTEREST_WEIGHT = 3;
const LEVEL_SHARE = 0.6;
const RATING_CAUTION = 3;
const UNANSWERED = 3;
const EXTRAS = 3;
const PRIME = 67_108_859;

type Input = {
  choices: Choices;
  entries: Entry[];
  seed: string;
  today: string;
};

const mix = (state: number, value: number): number =>
  (state * state + value * 7919 + 1) % PRIME;

const hash = (text: string): number => {
  let state = 1;

  for (const character of text) {
    state = mix(state, character.codePointAt(0) ?? 0);
  }

  return state;
};

const hashes = new Map(challenges.map(({ id }) => [id, hash(id)]));

const getSeason = (day: string): Challenge['season'] => {
  const month = Number(day.slice(5, 7));

  if (month >= 6 && month <= 9) {
    return 'summer';
  }

  return month === 12 || month <= 3 ? 'winter' : undefined;
};

const getAllowed = (choices: Choices, today: string): Challenge[] => {
  const season = getSeason(today);

  return challenges.filter(
    (challenge) =>
      challenge.comfort <= choices.comfort &&
      (challenge.season === undefined || challenge.season === season) &&
      challenge.exclusions.every((tag) => !choices.exclusions.includes(tag)),
  );
};

const getLatest = (
  entries: Entry[],
  status: Entry['status'],
): Map<string, string> => {
  const latest = new Map<string, string>();

  for (const { challengeId, day, status: actual } of entries) {
    if (actual === status && day > (latest.get(challengeId) ?? '')) {
      latest.set(challengeId, day);
    }
  }

  return latest;
};

const getRatingWeights = (
  history: Entry[],
): ((category: Category) => number) => {
  const totals = new Map<Category, { liked: number; shown: number }>();

  for (const entry of history) {
    const category = getChallenge(entry.challengeId)?.category;

    if (category === undefined) {
      continue;
    }

    const { liked, shown } = totals.get(category) ?? { liked: 0, shown: 0 };
    const like =
      entry.status === 'done' ? ((entry.longer ?? UNANSWERED) - 1) / 4 : 0;

    totals.set(category, { liked: liked + like, shown: shown + 1 });
  }

  return (category) => {
    const { liked, shown } = totals.get(category) ?? { liked: 0, shown: 0 };

    return 1 + liked / (shown + RATING_CAUTION);
  };
};

// A weighted draw: the shortest wait goes first. A wait depends only on the
// seed, the day, and earlier days, so taking one out never reorders the rest.
const shuffle = (
  candidates: Challenge[],
  {
    choices,
    history,
    seed,
    today,
  }: Omit<Input, 'entries'> & { history: Entry[] },
): Challenge[] => {
  const getRatingWeight = getRatingWeights(history);
  const day = hash(`${seed} ${today}`);
  const groups = new Map<string, Challenge[]>();
  const totals = { below: 0, level: 0 };
  const waits: { challenge: Challenge; wait: number }[] = [];

  const getWeight = (category: Category): number =>
    getRatingWeight(category) *
    (choices.interests.includes(category) ? INTEREST_WEIGHT : 1);

  const getBand = (challenge: Challenge): 'below' | 'level' =>
    challenge.comfort === choices.comfort ? 'level' : 'below';

  for (const challenge of candidates) {
    const band = getBand(challenge);
    const key = `${band} ${challenge.category}`;
    const group = groups.get(key);

    if (group) {
      group.push(challenge);
    } else {
      groups.set(key, [challenge]);
      totals[band] += getWeight(challenge.category);
    }
  }

  for (const group of groups.values()) {
    const [first] = group;
    const band = getBand(first);
    const share = band === 'level' ? LEVEL_SHARE : 1 - LEVEL_SHARE;
    const weight =
      (share * getWeight(first.category)) / totals[band] / group.length;

    for (const challenge of group) {
      const draw = mix(mix(day, hashes.get(challenge.id) ?? 0), day);

      waits.push({
        challenge,
        wait: -Math.log((draw + 1) / (PRIME + 1)) / weight,
      });
    }
  }

  return waits
    .sort((a, b) => a.wait - b.wait)
    .map(({ challenge }) => challenge);
};

const getOrder = ({
  choices,
  entries,
  seed,
  today,
}: Input): { fresh: Challenge[]; getResting: () => Challenge[] } => {
  const history = entries.filter((entry) => entry.day < today);
  const done = getLatest(history, 'done');
  const swapped = getLatest(history, 'swapped');
  const doneLimit = addDays(today, -REST_DONE);
  const swappedLimit = addDays(today, -REST_SWAPPED);
  const yesterday = addDays(today, -1);
  const recent = new Set(
    history
      .filter(
        ({ day, source, status }) =>
          day === yesterday && source !== 'extra' && status !== 'swapped',
      )
      .map(({ challengeId }) => getChallenge(challengeId)?.category),
  );

  const getDone = ({ id }: Challenge): string => done.get(id) ?? '';
  const isSwapped = ({ id }: Challenge): boolean =>
    (swapped.get(id) ?? '') >= swappedLimit;
  const isFresh = (challenge: Challenge): boolean =>
    getDone(challenge) < doneLimit && !isSwapped(challenge);

  const allowed = getAllowed(choices, today);
  const fresh = shuffle(
    allowed.filter((challenge) => isFresh(challenge)),
    {
      choices,
      history,
      seed,
      today,
    },
  );

  return {
    fresh: [
      ...fresh.filter(({ category }) => !recent.has(category)),
      ...fresh.filter(({ category }) => recent.has(category)),
    ],
    getResting: () =>
      allowed
        .filter((challenge) => !isFresh(challenge))
        .sort(
          (a, b) =>
            Number(isSwapped(a)) - Number(isSwapped(b)) ||
            getDone(a).localeCompare(getDone(b)),
        ),
  };
};

export const pickDaily = (input: Input): Challenge => {
  const { fresh, getResting } = getOrder(input);
  const swapped = new Set(
    input.entries
      .filter(({ day, status }) => day === input.today && status === 'swapped')
      .map(({ challengeId }) => challengeId),
  );
  const isLeft = ({ id }: Challenge): boolean => !swapped.has(id);
  const pick = fresh.find((challenge) => isLeft(challenge));

  if (pick) {
    return pick;
  }

  const resting = getResting();

  return (
    resting.find((challenge) => isLeft(challenge)) ?? [...fresh, ...resting][0]
  );
};

export const pickExtras = (input: {
  category?: Category;
  choices: Choices;
  entries: Entry[];
  minutes?: number;
  today: string;
}): Challenge[] => {
  const { category, choices, entries, minutes, today } = input;
  const { fresh } = getOrder({ choices, entries, seed: 'extras', today });
  const taken = new Set(
    entries
      .filter(({ day }) => day >= today)
      .map(({ challengeId }) => challengeId),
  );

  return fresh
    .filter(
      (challenge) =>
        !taken.has(challenge.id) &&
        (category === undefined || challenge.category === category) &&
        (minutes === undefined || challenge.minutes <= minutes),
    )
    .slice(0, EXTRAS);
};
