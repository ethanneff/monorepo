import { type Category, type Comfort, type Entry, type Rating } from '@/types';
import { addDays } from '../rules/days';
import { makeEntry } from '../rules/testing';
import { pickDaily } from './pick';
import { offerExtras } from './pickExtras';
import { getLongestCategory } from './pickLongest';
import { getPickReason, type PickReason } from './pickReason';
import { type Challenge, type Choices } from './types';

const REST = 90;
const YEAR = 365;
const EXTRAS = 3;

/** The first day of everyone made up here. */
const start = '2026-12-28';
const DAYS = 60;

export type Person = { choices: Choices; entries: Entry[]; picks: Pick[] };

export type Pick = {
  challenge: Challenge;
  day: number;
  /** What the person had done and swapped when it was picked. */
  entries: Entry[];
  isFirst: boolean;
  isKept: boolean;
  seed: string;
  today: string;
};

/** What someone does with a challenge: another one, or an answer. */
type React = (challenge: Challenge) => 'swap' | Rating;

export const isSocial = ({ category }: Challenge): boolean =>
  category === 'social';

/** Someone with one swap a day, who does whatever comes after it. */
const live = (choices: Choices, react: React, seed: string): Person => {
  const entries: Entry[] = [];
  const picks: Pick[] = [];

  const take = (day: number, isFirst: boolean): void => {
    const today = addDays(start, day);
    const before = { entries: [...entries], seed, today };
    const challenge = pickDaily({ choices, ...before });
    const answer = react(challenge);
    const isKept = answer !== 'swap' || !isFirst;

    picks.push({ ...before, challenge, day, isFirst, isKept });
    entries.push(
      makeEntry(today, {
        challengeId: challenge.id,
        ...(isKept
          ? { longer: answer === 'swap' ? 2 : answer }
          : { status: 'swapped' }),
      }),
    );

    if (!isKept) {
      take(day, false);
    }
  };

  for (let day = 0; day < DAYS; day += 1) {
    take(day, true);
  }

  return { choices, entries, picks };
};

export const liveAll = (
  choices: Choices,
  react: React,
  people = 40,
): Person[] =>
  Array.from({ length: people }, (_, index) =>
    live(choices, react, `person-${index}`),
  );

const getFirsts = (people: Person[]): Pick[] =>
  people.flatMap(({ picks }) => picks.filter(({ isFirst }) => isFirst));

const getShare = (picks: Pick[], fits: (pick: Pick) => boolean): number =>
  picks.filter((pick) => fits(pick)).length / picks.length;

/** How much of what comes first on a day is social. */
export const getSocialShare = (
  people: Person[],
  from: number,
  until = DAYS,
): number =>
  getShare(
    getFirsts(people).filter(({ day }) => day >= from && day < until),
    ({ challenge }) => isSocial(challenge),
  );

/** How many of the days end with something that needs someone. */
export const getCompanyShare = (people: Person[]): number =>
  getShare(
    people.flatMap(({ picks }) => picks.filter(({ isKept }) => isKept)),
    ({ challenge }) => challenge.needs?.includes('company') === true,
  );

/** The most gentler picks someone met, among all of them and those they kept. */
export const getGentler = ({ choices, picks }: Person) => {
  const isGentler = ({ challenge }: Pick): boolean =>
    challenge.comfort < choices.comfort;

  return {
    all: getShare(picks, isGentler),
    inFirstDays: picks.filter((pick) => pick.day < 3 && isGentler(pick)).length,
    kept: getShare(
      picks.filter(({ isKept }) => isKept),
      isGentler,
    ),
  };
};

type Told = { isTrue: boolean; reason: PickReason };

/** Every reason given for a first pick, checked by picking again without it. */
export const getReasons = (people: Person[]): Told[] =>
  people.flatMap((person) =>
    getFirsts([person]).flatMap(
      ({ challenge, entries, seed, today }): Told[] => {
        const input = { choices: person.choices, entries, seed, today };
        const reason = getPickReason({ ...input, challengeId: challenge.id });

        if (!reason) {
          return [];
        }

        const isRated = reason.kind === 'rated';
        const { category } = pickDaily({
          ...input,
          entries: isRated
            ? entries.map((entry) => ({ ...entry, longer: undefined }))
            : entries.filter(({ status }) => status !== 'swapped'),
        });

        return [
          {
            isTrue:
              category !== challenge.category &&
              reason.category === (isRated ? challenge.category : category),
            reason,
          },
        ];
      },
    ),
  );

/** How many are told that a category felt longest, or that this one did. */
export const countNamed = (people: Person[], named?: Category): number =>
  people
    .map(({ entries }) => getLongestCategory(entries))
    .filter((category) => category && (named ?? category) === category).length;

/** Answers from 2 to 5 that say nothing about the category. */
export const makeMood = (): (() => Rating) => {
  const moods: Rating[] = [2, 3, 3, 3, 4, 4, 4, 5, 5];
  let state = 7;

  return () => {
    state = (state * 48_271) % 2_147_483_647;

    return moods[state % moods.length];
  };
};

/** How often a category comes in the week after five swaps of it. */
export const getShareAfterSwaps = (
  category: Category,
  interests: Category[],
): number => {
  const swaps = Array.from({ length: 5 }, (_, day) =>
    makeEntry(addDays(start, day), {
      challengeId: `${category}-0${10 + day}`,
      status: 'swapped',
    }),
  );
  const picks = Array.from({ length: 120 }, (_, person) =>
    Array.from({ length: 7 }, (_item, day) =>
      pickDaily({
        choices: { comfort: 2, exclusions: [], interests },
        entries: swaps,
        seed: `person-${person}`,
        today: addDays(start, day + 6),
      }),
    ),
  ).flat();

  return (
    picks.filter((challenge) => challenge.category === category).length /
    picks.length
  );
};

/**
A year with three extras a day, for someone who takes `favorite` offers once
nothing new is left at their level.
*/
export const spendYear = ({
  answer,
  comfort,
  exclusions = [],
  favorite,
}: {
  answer: () => Rating | undefined;
  comfort: Comfort;
  exclusions?: Choices['exclusions'];
  favorite: 'again' | 'bolder';
}) => {
  const choices: Choices = { comfort, exclusions, interests: ['creative'] };
  const entries: Entry[] = [];
  const last = new Map<string, number>();
  const result = { missingExtras: 0, repeatedDays: 0, repeatedExtras: 0 };

  const take = (id: string, day: number, source: Entry['source']): number => {
    const rest = day - (last.get(id) ?? -Infinity);

    last.set(id, day);
    entries.push(
      makeEntry(addDays(start, day), {
        challengeId: id,
        longer: answer(),
        source,
      }),
    );

    return rest <= REST ? 1 : 0;
  };

  const takeExtra = (day: number): void => {
    const { again, bolder, fresh } = offerExtras({
      choices,
      entries,
      today: addDays(start, day),
    });
    const old = again?.challenges ?? [];
    const next = bolder?.challenges ?? [];
    const pick = [
      ...fresh,
      ...(favorite === 'again' ? [...old, ...next] : [...next, ...old]),
    ].at(0);

    if (pick) {
      result.repeatedExtras += take(pick.id, day, 'extra');
    } else {
      result.missingExtras += 1;
    }
  };

  for (let day = 0; day < YEAR; day += 1) {
    const today = addDays(start, day);
    const { id } = pickDaily({ choices, entries, seed: 'person', today });

    result.repeatedDays += take(id, day, 'daily');

    for (let extra = 0; extra < EXTRAS; extra += 1) {
      takeExtra(day);
    }
  }

  return result;
};
