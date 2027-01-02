import { describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { journeys } from '@/challenges/journeys';
import { getChallenge } from '@/challenges/library';
import { type Choices } from '@/challenges/types';
import { makeEntry } from '@/rules/testing';
import { getJourneyLine } from '@/today/getJourneyLine';
import { type Entry } from '@/types';
import { getJourneyPlan, getOtherEnding, getProgress } from '../journey';

const start = '2026-12-01';
const [courage, , play] = journeys;
const choices: Choices = { comfort: 3, exclusions: [], interests: [] };

const index = (entries: Entry[]) =>
  Object.fromEntries(entries.map((entry) => [entry.id, entry]));

/** The first days of a journey, one a day. */
const finish = (
  { days, id }: { days: string[]; id: string },
  count: number,
  from: string,
): Entry[] =>
  days.slice(0, count).map((challengeId, day) =>
    makeEntry(addDays(from, day), {
      challengeId,
      journeyId: id,
      source: 'journey',
    }),
  );

const look = (id: string, startedOn: string, entries: Entry[]) =>
  getProgress(
    {
      choices,
      entries: index(entries),
      journey: { id, startedOn },
      seed: 'one',
    },
    true,
  );

const getArrivals = (ids: string[]): string[] =>
  ids.flatMap((id) => getChallenge(id)?.arrival ?? []);

describe('the place in a journey', () => {
  it('is kept while another one is under way', () => {
    expect.assertions(3);

    const entries = [
      ...finish(courage, 12, start),
      ...finish(play, 2, addDays(start, 12)),
    ];
    const today = addDays(start, 14);

    expect(look('play', addDays(start, 12), entries).done).toBe(2);
    expect(look('courage', today, entries)).toStrictEqual({
      challengeId: courage.days[12],
      done: 12,
      isFinished: false,
    });
    expect(
      getJourneyPlan('courage', {
        choices,
        entries: index(entries),
        seed: 'one',
      }).days,
    ).toStrictEqual(courage.days);
  });

  it('is said on the day after coming back', () => {
    expect.assertions(1);

    const entries = finish(courage, 12, start);
    const next = makeEntry(addDays(start, 20), {
      challengeId: courage.days[12],
      journeyId: 'courage',
      source: 'journey',
      status: 'active',
    });

    expect(
      getJourneyLine(
        {
          entries: index([...entries, next]),
          journey: { id: 'courage', startedOn: addDays(start, 20) },
        },
        next,
      ),
    ).toBe('Day 13 of 30 Days of Courage');
  });

  it('is the end when the rest is done after coming back', () => {
    expect.assertions(1);

    const all = finish(courage, 30, start);

    expect(look('courage', addDays(start, 12), all).isFinished).toBe(true);
  });

  it('is the start again once it was finished', () => {
    expect.assertions(1);

    expect(
      look('courage', addDays(start, 30), finish(courage, 30, start)).done,
    ).toBe(0);
  });

  it('counts a day once when its memory was deleted and it was done again', () => {
    expect.assertions(3);

    const [first, second] = finish(courage, 2, start);
    const deleted: Entry = { ...second, deletedAt: 1, journeyId: undefined };
    const again: Entry = { ...second, id: 'again' };
    const swapped: Entry = { ...again, id: 'swapped', status: 'swapped' };

    expect(look('courage', start, [first, deleted]).done).toBe(2);
    expect(look('courage', start, [first, deleted, swapped]).done).toBe(2);
    expect(
      look('courage', start, [first, deleted, { ...again, status: 'active' }])
        .done,
    ).toBe(1);
  });
});

describe('the last day of a journey', () => {
  const { 29: last } = courage.days;
  const today = addDays(start, 29);

  it('stays an ending of its own when that was done lately', () => {
    expect.assertions(3);

    const done = makeEntry(start, { challengeId: last });
    const { days, renewed } = getJourneyPlan('courage', {
      choices,
      entries: index([done]),
      seed: 'one',
    });

    expect(days.at(-1)).not.toBe(last);
    expect(getArrivals(days)).toStrictEqual(['courage']);
    expect(renewed).toBe(1);
  });

  it('is swapped for its other endings, one after the other', () => {
    expect.assertions(2);

    const entries: Entry[] = [];
    const seen: string[] = [];
    let next: string | undefined = last;

    while (next !== undefined) {
      const entry = makeEntry(today, {
        challengeId: next,
        source: 'journey',
        status: 'swapped',
      });

      seen.push(next);
      entries.push(entry);
      next = getOtherEnding({ choices, entries: index(entries) }, entry);
    }

    expect(new Set(seen).size).toBe(4);
    expect(getArrivals(seen)).toStrictEqual(seen.map(() => 'courage'));
  });

  it('is the only one that has them', () => {
    expect.assertions(1);

    expect(
      getOtherEnding(
        { choices, entries: {} },
        { challengeId: courage.days[0], day: today, source: 'journey' },
      ),
    ).toBeUndefined();
  });
});
