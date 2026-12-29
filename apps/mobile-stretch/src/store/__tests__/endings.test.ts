import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { journeys } from '@/challenges/journeys';
import { getChallenge } from '@/challenges/library';
import { addDays } from '@/rules/days';
import { makeEntry } from '@/rules/testing';
import { at, makePhone } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const today = '2027-07-01';
const [courage] = journeys;

const getNeeds = (seed: string, hour: number) => {
  jest.setSystemTime(at(today, hour));

  const store = makePhone().open();

  store.setState({ seed });

  const { challengeId } = store.getState().actions.openToday(false);

  return getChallenge(challengeId)?.needs ?? [];
};

const countLight = (hour: number): number =>
  Array.from({ length: 150 }, (_, person) =>
    getNeeds(`person-${person}`, hour),
  ).filter((needs) => needs.includes('daylight')).length;

describe('what comes on a day', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('is another ending each time the last day of a journey is swapped', () => {
    expect.assertions(2);

    const store = makePhone().open();
    const start = addDays(today, -29);
    const entries = courage.days.slice(0, 29).map((challengeId, day) =>
      makeEntry(addDays(start, day), {
        challengeId,
        journeyId: 'courage',
        source: 'journey',
      }),
    );

    store.setState({
      entries: Object.fromEntries(entries.map((entry) => [entry.id, entry])),
      journey: { id: 'courage', startedOn: start },
    });

    const { actions } = store.getState();
    const open = (): string => actions.openToday(true).challengeId;
    const seen = [open()];

    for (let swap = 0; swap < 3; swap += 1) {
      actions.swap(actions.openToday(true).id, true);
      seen.push(open());
    }

    expect(new Set(seen).size).toBe(4);
    expect(seen.map((id) => getChallenge(id)?.arrival)).toStrictEqual(
      seen.map(() => 'courage'),
    );
  });

  it('needs daylight only until three in the afternoon', () => {
    expect.assertions(2);

    expect(countLight(14)).toBeGreaterThan(0);
    expect(countLight(15)).toBe(0);
  });
});
