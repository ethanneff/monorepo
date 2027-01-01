import { type Entry } from '@/types';
import { addDays } from '../rules/days';
import { getChallenge } from './library';
import { getOrder, type Input } from './pickOrder';
import { needsLight } from './pickPool';
import { type Challenge } from './types';

/** Days at the chosen level that come between two gentler ones. */
const LEVEL_DAYS = 3;

/** Whether today and the last days with a pick had none that was gentler. */
const isGentlerDue = (
  picks: Entry[],
  { choices: { comfort: chosen }, today }: Input,
): boolean => {
  const days = [...new Set(picks.map(({ day }) => day))]
    .filter((day) => day < today)
    .sort((a, b) => b.localeCompare(a));
  const start = days.at(LEVEL_DAYS - 1);

  return (
    start !== undefined &&
    picks.every(
      ({ challengeId, day }) =>
        day < start || (getChallenge(challengeId)?.comfort ?? chosen) >= chosen,
    )
  );
};

/**
The day's challenge. It is not of a category that came yesterday or was swapped
today, and at most one in four is gentler than the chosen level, for as long as
enough others are left. The first day brings what someone just said they like.
One that needs daylight only takes the place of another of its category and
level, so the hour changes nothing that was said about the day before.
*/
export const pickDaily = (input: Input): Challenge => {
  const { choices, entries, isLight = false, today } = input;
  const { fresh, getResting } = getOrder(input);
  const yesterday = addDays(today, -1);
  // What is open or done today must not change what today's pick was.
  const isSettled = ({ day, status }: Entry): boolean =>
    day === today ? status === 'swapped' : day < today;
  const settled = entries.filter((entry) => isSettled(entry));
  const swapped = new Set(
    settled
      .filter(({ day }) => day === today)
      .map(({ challengeId }) => challengeId),
  );
  const recent = new Set(
    settled
      .filter(
        ({ day, source }) =>
          day >= yesterday && source !== 'extra' && source !== 'first',
      )
      .map(({ challengeId }) => getChallenge(challengeId)?.category),
  );
  const mayBeGentler = isGentlerDue(
    settled.filter(({ source }) => source === 'daily'),
    input,
  );

  const isFirstDay =
    choices.interests.length > 0 &&
    entries.some(({ day, source }) => day === today && source === 'first');

  const getRank = ({ category, comfort }: Challenge): number =>
    (recent.has(category) ? 4 : 0) +
    (isFirstDay && !choices.interests.includes(category) ? 2 : 0) +
    (!mayBeGentler && comfort < choices.comfort ? 1 : 0);
  const isLeft = ({ id }: Challenge): boolean => !swapped.has(id);

  const left = fresh.filter((challenge) => isLeft(challenge));
  const pick = left
    .filter((challenge) => !needsLight(challenge))
    .sort((a, b) => getRank(a) - getRank(b))
    .at(0);

  if (pick) {
    return (
      (isLight
        ? left.find(
            ({ category, comfort }) =>
              category === pick.category && comfort === pick.comfort,
          )
        : undefined) ?? pick
    );
  }

  const others = getResting().filter((challenge) => !needsLight(challenge));

  return (
    others.find((challenge) => isLeft(challenge)) ??
    [...fresh.filter((challenge) => !needsLight(challenge)), ...others][0]
  );
};
