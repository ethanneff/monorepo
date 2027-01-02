import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { addDays } from '@shared/time';
import { journeys } from '@/challenges/journeys';
import { toEntry, toRow } from '@/data/rows';
import { getJourneyView } from '@/plus/getJourneyView';
import { at, makePhone } from '../testing';

const today = '2026-12-28';
const [courage] = journeys;

const go = (count: number): void => {
  jest.setSystemTime(at(addDays(today, count)));
};

describe('a journey after a memory is deleted', () => {
  let store = makePhone().open();

  const finish = (count: number, isPlus: boolean): string => {
    go(count);

    const { actions } = store.getState();
    const { id } = actions.openToday(isPlus);

    actions.finish(id, { note: 'Private words' });

    return id;
  };

  const look = (count: number, isPlus = true) =>
    getJourneyView(store.getState(), {
      id: 'courage',
      isPlus,
      today: addDays(today, count),
    });

  /** The same days on a new phone, where only the account's copies are. */
  const restore = (): void => {
    store.setState(({ entries }) => ({
      entries: Object.fromEntries(
        Object.entries(entries).map(([id, entry]) => [
          id,
          toEntry(toRow(entry)),
        ]),
      ),
    }));
  };

  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    store = makePhone().open();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('stays finished, here and on a new phone', () => {
    expect.assertions(3);

    const { actions } = store.getState();

    actions.startJourney('courage', true);

    const ids = courage.days.map((_, day) => finish(day, true));

    go(31);
    actions.removeEntry(ids[0]);
    actions.removeEntry(ids[4]);
    actions.removeEntry(ids[29]);

    expect(look(31)).toMatchObject({ done: 0, wasFinished: true });

    restore();

    expect(store.getState().entries[ids[4]].journeyId).toBeUndefined();
    expect(look(31)).toMatchObject({ done: 0, wasFinished: true });
  });

  it('keeps its place and the free days that are left', () => {
    expect.assertions(4);

    const { actions } = store.getState();

    actions.startJourney('courage', false);
    actions.removeEntry(finish(0, false));
    go(1);
    actions.stopJourney();

    expect(look(1, false)).toMatchObject({ done: 1, status: 'open' });

    restore();

    expect(look(1, false)).toMatchObject({ done: 1, status: 'open' });
    expect(actions.startJourney('courage', false)).toBe('done');
    expect(actions.startJourney('play', false)).toBe('needsPlus');
  });

  it('keeps nothing personal', () => {
    expect.assertions(1);

    const { actions } = store.getState();

    actions.startJourney('courage', true);

    const id = finish(0, true);

    actions.removeEntry(id);

    expect(new Set(Object.keys(store.getState().entries[id]))).toStrictEqual(
      new Set([
        'challengeId',
        'day',
        'deletedAt',
        'id',
        'journeyId',
        'source',
        'status',
        'updatedAt',
      ]),
    );
  });
});
