import { type Category, type Comfort, type Entry } from '@/types';
import { addDays } from '../rules/days';
import { getOrder } from './pickOrder';
import { getPool, getRestStart, needsLight } from './pickPool';
import { type Challenge, type Choices } from './types';

/** How many to choose from. */
const OFFERED = 3;
/**
How many the daily challenge needs while a finished one rests: one for each of
the 90 days, and some for swaps.
*/
const DAILY_NEEDS = 110;
const DAILY_NEEDS_AT_LEVEL = 75;
/** Extras may always use this much of the chosen level. */
const LEAST_AT_LEVEL = 0.25;
/** A favorite may come back sooner than others, because the person asks for it. */
const REST_FAVORITE = 30;
const FAVORITE = 4;
const SHORT = 2;

export type ExtrasInput = {
  category?: Category;
  choices: Choices;
  entries: Entry[];
  /** Whether enough of the day is left for what needs daylight. */
  isLight?: boolean;
  minutes?: number;
  today: string;
};

export type ExtrasOffer = {
  /** What was done before, the longest ago first. Only when little is left. */
  again?: {
    challenges: Challenge[];
    /** Whether these felt long. Without any that did, it is what else was done. */
    isFavorite: boolean;
  };
  /** New ones of a level up, the next one if it has any. Only when little is left. */
  bolder?: { challenges: Challenge[]; comfort: Comfort };
  /** New ones that fit, three at most. Fewer means little is left. */
  fresh: Challenge[];
};

const levels: Comfort[] = [1, 2, 3];

const getNext = (comfort: Comfort): Comfort => (comfort === 1 ? 2 : 3);

const getFilter =
  ({
    category,
    entries,
    isLight = false,
    minutes,
    today,
  }: ExtrasInput): ((challenge: Challenge) => boolean) =>
  (challenge) =>
    (category === undefined || challenge.category === category) &&
    (minutes === undefined ||
      (challenge.minutes <= minutes && !challenge.trip)) &&
    (isLight || !needsLight(challenge)) &&
    entries.every(
      ({ challengeId, day }) => day < today || challengeId !== challenge.id,
    );

/** The last time each challenge was finished or swapped before today. */
const getLastUsed = (entries: Entry[], today: string): Map<string, Entry> => {
  const last = new Map<string, Entry>();

  for (const entry of entries) {
    const { challengeId, day, status } = entry;

    if (
      status !== 'active' &&
      day < today &&
      day >= (last.get(challengeId)?.day ?? '')
    ) {
      last.set(challengeId, entry);
    }
  }

  return last;
};

/**
Extras leave enough for the daily challenge, so that it stays new. One that an
extra used lately is not part of what the daily challenge still has, and one of
a season is never counted on, because it will be gone.
*/
const getIsSpare = ({
  choices,
  entries,
  today,
}: ExtrasInput): ((challenge: Challenge) => boolean) => {
  const last = getLastUsed(entries, today);
  const start = getRestStart(today);
  const isUsed = ({ id }: Challenge): boolean => {
    const entry = last.get(id);

    return (
      entry?.source === 'extra' && entry.status === 'done' && entry.day >= start
    );
  };
  const isAtLevel = ({ comfort }: Challenge): boolean =>
    comfort === choices.comfort;
  const pool = getPool(choices, today).filter(
    ({ seasons }) => seasons === undefined,
  );
  const used = pool.filter((challenge) => isUsed(challenge));
  const level = pool.filter((challenge) => isAtLevel(challenge)).length;
  const isPoolSpare = used.length < pool.length - DAILY_NEEDS;
  const isLevelSpare =
    used.filter((challenge) => isAtLevel(challenge)).length <
    Math.max(level - DAILY_NEEDS_AT_LEVEL, level * LEAST_AT_LEVEL);

  return (challenge) =>
    challenge.comfort > choices.comfort ||
    challenge.seasons !== undefined ||
    isUsed(challenge) ||
    (isPoolSpare && (isLevelSpare || !isAtLevel(challenge)));
};

const getFresh = (input: ExtrasInput): Challenge[] => {
  const { choices, entries, today } = input;
  const fits = getFilter(input);
  const isSpare = getIsSpare(input);

  return getOrder({ choices, entries, seed: 'extras', today }).fresh.filter(
    (challenge) => fits(challenge) && isSpare(challenge),
  );
};

/** New ones of the first level above the chosen one that still has any. */
const getBolder = (input: ExtrasInput): ExtrasOffer['bolder'] => {
  const { choices, entries, today } = input;
  const fits = getFilter(input);

  return levels
    .filter((comfort) => comfort > choices.comfort)
    .map((comfort) => ({
      challenges: getOrder({
        choices: { ...choices, comfort },
        entries,
        seed: 'extras',
        today,
      })
        .fresh.filter(
          (challenge) => challenge.comfort === comfort && fits(challenge),
        )
        .slice(0, OFFERED),
      comfort,
    }))
    .find(({ challenges }) => challenges.length > 0);
};

const getAgain = (input: ExtrasInput): ExtrasOffer['again'] => {
  const { choices, entries, today } = input;
  const fits = getFilter(input);
  const isSpare = getIsSpare(input);
  const last = getLastUsed(entries, today);
  const latest = addDays(today, -REST_FAVORITE);
  const done = getPool(choices, today, { most: getNext(choices.comfort) })
    .flatMap((challenge) => {
      const entry = last.get(challenge.id);

      return entry?.status === 'done' &&
        entry.day <= latest &&
        entry.deletedAt === undefined &&
        fits(challenge) &&
        isSpare(challenge)
        ? { challenge, entry }
        : [];
    })
    .sort((a, b) => a.entry.day.localeCompare(b.entry.day));
  const favorites = done.filter(
    ({ entry: { longer = 0 } }) => longer >= FAVORITE,
  );
  const others = done.filter(
    ({ entry: { longer } }) => longer === undefined || longer > SHORT,
  );
  const isFavorite = favorites.length > 0;
  const challenges = (isFavorite ? favorites : others)
    .slice(0, OFFERED)
    .map(({ challenge }) => challenge);

  return challenges.length > 0 ? { challenges, isFavorite } : undefined;
};

/** Puts one of each category first, starting with what someone likes. */
const vary = (picks: Challenge[], interests: Category[]): Challenge[] => {
  const kinds = new Set([
    ...interests,
    ...picks.map(({ category }) => category),
  ]);
  const firsts = [...kinds].flatMap(
    (kind) => picks.find(({ category }) => category === kind) ?? [],
  );

  return [...new Set([...firsts, ...picks])];
};

/** New extras of different kinds, and what else there is when few are left. */
export const offerExtras = (input: ExtrasInput): ExtrasOffer => {
  const fresh = vary(getFresh(input), input.choices.interests).slice(
    0,
    OFFERED,
  );

  return fresh.length < OFFERED
    ? { again: getAgain(input), bolder: getBolder(input), fresh }
    : { fresh };
};
