import { describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { journeys } from '@/challenges/journeys';
import { challenges, getChallenge } from '@/challenges/library';
import { pickDaily } from '@/challenges/pick';
import { offerExtras } from '@/challenges/pickExtras';
import { type Choices } from '@/challenges/types';
import { makeEntry } from '@/rules/testing';
import { type Comfort, type Entry } from '@/types';
import { getJourneyPlan, getProgress } from '../journey';

const today = '2026-12-28';
const [courage] = journeys;
const choices: Choices = { comfort: 3, exclusions: [], interests: [] };

const finish = (
  challengeId: string,
  day: string,
  source: Entry['source'] = 'daily',
): Entry => makeEntry(day, { challengeId, source });

const index = (entries: Entry[]) =>
  Object.fromEntries(entries.map((entry) => [entry.id, entry]));

const makePlan = (entries: Entry[]) =>
  getJourneyPlan('courage', { choices, entries: index(entries), seed: 'one' });

const getCategory = (id: string) => getChallenge(id)?.category;

/** Sixty daily challenges, then a journey with an extra a day. */
const live = (comfort: Comfort, person: number): string[] => {
  const seed = `person-${person}`;
  const mine: Choices = { ...choices, comfort };
  const journey = { id: journeys[person % 3].id, startedOn: today };
  const entries: Entry[] = [];

  for (let day = -60; day < 0; day += 1) {
    const now = addDays(today, day);
    const { id } = pickDaily({ choices: mine, entries, seed, today: now });

    entries.push(finish(id, now));
  }

  for (let day = 0; day < 30; day += 1) {
    const now = addDays(today, day);
    const { challengeId = '' } = getProgress(
      { choices: mine, entries: index(entries), journey, seed },
      true,
    );

    entries.push(finish(challengeId, now, 'journey'));

    const { fresh } = offerExtras({ choices: mine, entries, today: now });

    entries.push(
      ...fresh.slice(0, 1).map(({ id }) => finish(id, now, 'extra')),
    );
  }

  return entries.map(({ challengeId }) => challengeId);
};

describe('a journey of someone who did challenges before', () => {
  it('replaces what was done in the 90 days before the last one done', () => {
    expect.assertions(4);

    const [first, second, third] = courage.days;
    const { days, renewed } = makePlan([
      finish(first, addDays(today, -91)),
      finish(second, addDays(today, -90)),
      finish(third, today, 'extra'),
    ]);

    expect(days[0]).toBe(first);
    expect(days.filter((id) => !courage.days.includes(id))).toStrictEqual(
      days.slice(1, 3),
    );
    expect(days.slice(1, 3).map((id) => getCategory(id))).toStrictEqual(
      [second, third].map((id) => getCategory(id)),
    );
    expect(renewed).toBe(2);
  });

  it('does not say it was changed for what someone left out', () => {
    expect.assertions(1);

    expect(makePlan([finish(courage.days[0], today)]).adapted).toBe(
      makePlan([]).adapted,
    );
  });

  it('keeps its days when nothing else is left', () => {
    expect.assertions(1);

    const everything = challenges.map(({ id }) => finish(id, today));

    expect(makePlan(everything)).toStrictEqual(makePlan([]));
  });

  it.each<[string, Comfort]>([
    ['gentle', 1],
    ['curious', 2],
    ['bold', 3],
  ])(
    'repeats nothing after 60 %s days, with an extra a day',
    (_name, comfort) => {
      expect.assertions(1);

      const people = Array.from({ length: 6 }, (_, person) =>
        live(comfort, person),
      );

      expect(people.map((ids) => ids.length - new Set(ids).size)).toStrictEqual(
        people.map(() => 0),
      );
    },
  );

  it('keeps the days behind, and never gives one of them again', () => {
    expect.assertions(2);

    // The second day was swapped for one that the journey has later.
    const { 0: first, 20: later } = courage.days;
    const state = {
      choices,
      entries: index([
        finish(first, addDays(today, -2), 'journey'),
        finish(later, addDays(today, -1), 'journey'),
      ]),
      journey: { id: 'courage', startedOn: addDays(today, -2) },
      seed: 'one',
    };
    const { days } = getJourneyPlan('courage', state);

    expect(days.slice(0, 2)).toStrictEqual([first, later]);
    expect({
      days: days.length,
      different: new Set(days).size,
      done: getProgress(state, true).done,
    }).toStrictEqual({ days: 30, different: 30, done: 2 });
  });
});
