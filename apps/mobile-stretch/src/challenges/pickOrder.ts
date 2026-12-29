import { type Comfort, type Entry } from '@/types';
import { addDays } from '../rules/days';
import { challenges } from './library';
import { getPool, getRestStart } from './pickPool';
import { getWeights } from './pickWeights';
import { type Challenge, type Choices, type Need } from './types';

const REST_SWAPPED = 14;
const PRIME = 67_108_859;

export type Input = {
  choices: Choices;
  entries: Entry[];
  /** Whether enough of the day is left for what needs daylight. */
  isLight?: boolean;
  seed: string;
  today: string;
};

const mix = (state: number, value: number): number =>
  (state * state + value * 7919 + 1) % PRIME;

export const hash = (text: string): number => {
  let state = 1;

  for (const character of text) {
    state = mix(state, character.codePointAt(0) ?? 0);
  }

  return state;
};

const hashes = new Map(challenges.map(({ id }) => [id, hash(id)]));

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

// A weighted draw: the shortest wait goes first. A wait depends only on the
// seed, the day, and earlier days, so taking one out never reorders the rest.
const shuffle = (
  candidates: Challenge[],
  { choices, entries, seed, today }: Input,
): Challenge[] => {
  const { getCategoryWeight, getLevelWeight } = getWeights(
    choices,
    entries,
    today,
  );
  const day = hash(`${seed} ${today}`);
  const sizes = new Map<string, number>();
  const totals = new Map<Comfort, number>();

  for (const { category, comfort, needs } of candidates) {
    // A day that is dark by now has the same chances as a light one.
    if (needs?.includes('daylight')) {
      continue;
    }

    const group = `${comfort} ${category}`;
    const size = sizes.get(group) ?? 0;

    sizes.set(group, size + 1);

    if (size === 0) {
      totals.set(
        comfort,
        (totals.get(comfort) ?? 0) + getCategoryWeight(category),
      );
    }
  }

  const getWait = ({ category, comfort, id }: Challenge): number => {
    const draw = mix(mix(day, hashes.get(id) ?? 0), day);
    const weight =
      (getLevelWeight(comfort) * getCategoryWeight(category)) /
      (totals.get(comfort) ?? 1) /
      (sizes.get(`${comfort} ${category}`) ?? 1);

    return -Math.log((draw + 1) / (PRIME + 1)) / weight;
  };

  return candidates
    .map((challenge) => ({ challenge, wait: getWait(challenge) }))
    .sort((a, b) => a.wait - b.wait)
    .map(({ challenge }) => challenge);
};

/**
What someone can do, split into what may come now and what still rests. It has
what needs daylight too, for the caller to leave out.
*/
export const getOrder = (
  input: Input,
  extra: Need[] = [],
): { fresh: Challenge[]; getResting: () => Challenge[] } => {
  const { choices, entries, today } = input;
  const history = entries.filter(({ day }) => day < today);
  const done = getLatest(history, 'done');
  const swapped = getLatest(history, 'swapped');
  const doneLimit = getRestStart(today);
  const swappedLimit = addDays(today, -REST_SWAPPED);

  const getDone = ({ id }: Challenge): string => done.get(id) ?? '';
  const isSwapped = ({ id }: Challenge): boolean =>
    (swapped.get(id) ?? '') >= swappedLimit;
  const isFresh = (challenge: Challenge): boolean =>
    getDone(challenge) < doneLimit && !isSwapped(challenge);

  const pool = getPool(choices, today, { extra: ['daylight', ...extra] });

  return {
    fresh: shuffle(
      pool.filter((challenge) => isFresh(challenge)),
      { ...input, entries: history },
    ),
    getResting: () =>
      pool
        .filter((challenge) => !isFresh(challenge))
        .sort(
          (a, b) =>
            Number(isSwapped(a)) - Number(isSwapped(b)) ||
            getDone(a).localeCompare(getDone(b)),
        ),
  };
};
