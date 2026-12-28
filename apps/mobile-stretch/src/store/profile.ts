import { type Pace, type Profile, type StretchState } from './types';

export const getProfile = ({
  choices,
  journey,
  onboarding,
  paces,
  prefersEasier,
  profileUpdatedAt,
  reminder,
  seed,
}: StretchState): Profile => ({
  choices,
  finishedAt: onboarding.finishedAt,
  journey,
  paces,
  prefersEasier,
  reminder,
  seed,
  updatedAt: profileUpdatedAt,
});

const isAnswer = (pace: Pace, index: number): boolean =>
  index > 0 || pace.isAnswer === true;

/** Adds the recap answers the other phone has, and keeps the starting point. */
const addAnswers = (paces: Pace[], other: Pace[]): Pace[] => {
  if (paces.length === 0) {
    return other;
  }

  const answered = new Set(
    paces.filter((pace, index) => isAnswer(pace, index)).map(({ day }) => day),
  );
  const missing = other.filter(
    (pace, index) => isAnswer(pace, index) && !answered.has(pace.day),
  );
  const [first, ...rest] = paces;

  return missing.length === 0
    ? paces
    : [
        first,
        ...[...rest, ...missing].sort((a, b) => a.day.localeCompare(b.day)),
      ];
};

const isTheirs = (mine: Profile, theirs: Profile, hasMet: boolean): boolean =>
  hasMet
    ? theirs.updatedAt > mine.updatedAt
    : theirs.finishedAt !== undefined ||
      (mine.finishedAt === undefined && theirs.updatedAt >= mine.updatedAt);

/**
Joins the phone's profile with the account's. The newest wins. When they meet
for the first time the account's does, unless its onboarding was never finished,
so signing in never replaces someone's journey with a new phone's defaults.
*/
export const mergeProfiles = (
  mine: Profile,
  theirs: Profile,
  hasMet: boolean,
): Profile => {
  const takesTheirs = isTheirs(mine, theirs, hasMet);
  const [winner, other] = takesTheirs ? [theirs, mine] : [mine, theirs];
  const paces = addAnswers(winner.paces, other.paces);
  const isAsSent =
    paces === winner.paces &&
    (takesTheirs || winner.updatedAt >= other.updatedAt);

  return {
    ...winner,
    paces,
    // The account only takes what is newer than its own.
    updatedAt: isAsSent
      ? winner.updatedAt
      : Math.max(mine.updatedAt, theirs.updatedAt) + 1,
  };
};
