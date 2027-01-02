import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { addDays } from '@shared/time';
import { getJourney, type Journey, journeys } from '@/challenges/journeys';
import { getChallenge } from '@/challenges/library';
import { isPossible } from '@/challenges/pickPool';
import { type Choices } from '@/challenges/types';
import { type Exclusion } from '@/types';
import { getJourneyPlan } from '../journey';
import { at, makePhone } from '../testing';

const today = '2026-12-28';
const tags: Exclusion[] = [
  'company',
  'goingOut',
  'physical',
  'spending',
  'strangers',
];

const sets = Array.from({ length: 2 ** tags.length }, (_, set) =>
  tags.filter((_tag, index) => Math.floor(set / 2 ** index) % 2 === 1),
);

const choose = (exclusions: Exclusion[]): Choices => ({
  comfort: 1,
  exclusions,
  interests: [],
});

const find = (id: string) => {
  const challenge = getChallenge(id);

  if (!challenge) {
    throw new Error(`${id} is not in the library`);
  }

  return challenge;
};

const makePlan = (exclusions: Exclusion[], seed: string, id = 'courage') =>
  getJourneyPlan(id, {
    choices: choose(exclusions),
    entries: {},
    seed,
  });

const plan = (seed: string) => makePlan(['strangers'], seed);

const breaks = (id: string, exclusions: Exclusion[]): boolean =>
  !isPossible(find(id), choose(exclusions));

/** Whether a challenge may stand in for one of a journey's days. */
const mayReplace = (
  id: string,
  old: string,
  { exclusions, journey }: { exclusions: Exclusion[]; journey: Journey },
) => {
  const [mine, original] = [find(id), find(old)];

  return (
    breaks(old, exclusions) &&
    [...journey.spares, ...(journey.alone?.days ?? [])].includes(id) &&
    mine.comfort <= original.comfort &&
    mine.cost === 'free' &&
    mine.seasons === undefined &&
    mine.trip === undefined
  );
};

/** Whether a day is the planned one, or a fair one in its place. */
const isFair = (
  id: string,
  planned: string,
  person: { exclusions: Exclusion[]; journey: Journey },
) => id === planned || mayReplace(id, planned, person);

/** The days as written for someone with these choices. */
const getPlanned = (journey: Journey, exclusions: Exclusion[]): string[] =>
  (exclusions.includes('company') ? journey.alone?.days : undefined) ??
  journey.days;

const courage = getJourney('courage');
const courageAlone = courage?.alone;

const isCourageAlone = (id: string): boolean =>
  courageAlone?.days.includes(id) === true ||
  courage?.spares.includes(id) === true;

describe('getJourneyPlan', () => {
  it.each(
    journeys.flatMap((journey) =>
      sets.map((exclusions) => ({ exclusions, journey })),
    ),
  )('fits $journey.id to $exclusions', ({ exclusions, journey }) => {
    expect.assertions(4);

    const plans = ['one', 'two', 'three'].map((seed) =>
      makePlan(exclusions, seed, journey.id),
    );
    const days = plans.flatMap((each) => each.days);
    const swaps = days
      .map((id, index) => ({
        id,
        old: journey.days[index % 30],
        planned: getPlanned(journey, exclusions)[index % 30],
      }))
      .filter(({ id, old }) => id !== old);

    // Every day differs from the others, and from the ones it may replace.
    expect(
      plans.map((each) => new Set([...each.days, ...journey.days]).size),
    ).toStrictEqual(plans.map(({ adapted }) => 30 + adapted));
    expect(days.filter((id) => breaks(id, exclusions))).toStrictEqual([]);
    expect(swaps).toHaveLength(
      plans.reduce((sum, { adapted }) => sum + adapted, 0),
    );
    expect(
      swaps.filter(
        ({ id, planned }) => !isFair(id, planned, { exclusions, journey }),
      ),
    ).toStrictEqual([]);
  });

  it('is the same for one person, and differs between people', () => {
    expect.assertions(2);

    expect(plan('one')).toStrictEqual(plan('one'));
    expect(plan('one').days).not.toStrictEqual(plan('two').days);
  });

  it('is as bold as it was written', () => {
    expect.assertions(1);

    const original = plan('one').days.map((_, day) =>
      find(journeys[0].days[day]),
    );
    const plans = Array.from({ length: 50 }, (_, seed) =>
      plan(String(seed)).days.map((id) => find(id)),
    );

    expect(
      plans.map((days) => days.map(({ comfort }) => comfort)),
    ).toStrictEqual(plans.map(() => original.map(({ comfort }) => comfort)));
  });

  it('stays about courage for someone who leaves out needing others', () => {
    expect.assertions(2);

    expect(makePlan(['company'], 'one').days).toStrictEqual(courageAlone?.days);
    expect(
      [
        makePlan(['company', 'goingOut', 'physical', 'spending'], 'one'),
        getJourneyPlan('courage', {
          choices: {
            ...choose(tags),
            hard: ['hearing', 'moving', 'seeing', 'standing'],
          },
          entries: {},
          seed: 'one',
        }),
      ].flatMap(({ days }) => days.filter((id) => !isCourageAlone(id))),
    ).toStrictEqual([]);
  });

  it('has no days for a journey that does not exist', () => {
    expect.assertions(1);

    expect(makePlan([], 'one', 'unknown')).toStrictEqual({
      adapted: 0,
      days: [],
      renewed: 0,
    });
  });
});

describe('a journey of someone who left things out', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('gives the planned days, also when it replaces today’s challenge', () => {
    expect.assertions(2);

    const store = makePhone().open();
    const { actions, seed } = store.getState();
    const choices = choose(tags);

    actions.setChoices(choices);
    actions.openToday(true);
    actions.startJourney('courage', true);

    const days = Array.from({ length: 30 }, (_, index) => {
      jest.setSystemTime(at(addDays(today, index)));

      const { challengeId, id } = actions.openToday(true);

      actions.finish(id, {});

      return challengeId;
    });

    expect(days).toStrictEqual(
      getJourneyPlan('courage', { choices, entries: {}, seed }).days,
    );
    expect(store.getState().journey).toBeUndefined();
  });
});
