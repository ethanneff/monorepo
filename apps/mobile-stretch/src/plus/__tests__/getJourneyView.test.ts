import { describe, expect, it } from '@jest/globals';
import { addDays } from '@shared/time';
import { type StretchState } from '@/store/types';
import { type Entry, type Exclusion } from '@/types';
import { getJourneyView } from '../getJourneyView';

const today = '2026-12-28';

const makeEntry = (index: number, day = `2026-12-${10 + index}`): Entry => ({
  challengeId: 'social-002',
  day,
  finishedAt: 1,
  id: `courage ${index}`,
  journeyId: 'courage',
  source: 'journey',
  status: 'done',
  updatedAt: 1,
});

const look = ({
  current,
  done = [],
  drafts = {},
  exclusions = [],
  id = 'courage',
  isPlus = false,
  startedOn = '2026-12-01',
}: {
  current?: string;
  done?: Entry[];
  drafts?: StretchState['drafts'];
  exclusions?: Exclusion[];
  id?: string;
  isPlus?: boolean;
  startedOn?: string;
}) =>
  getJourneyView(
    {
      choices: { comfort: 2, exclusions, interests: [] },
      drafts,
      entries: Object.fromEntries(done.map((entry) => [entry.id, entry])),
      journey: current ? { id: current, startedOn } : undefined,
      seed: 'seed',
    },
    { id, isPlus, today },
  );

const days = (count: number) =>
  Array.from({ length: count }, (_, index) => makeEntry(index));

describe('getJourneyView', () => {
  it('is open before anyone started one', () => {
    expect(look({})).toMatchObject({
      adapted: 0,
      done: 0,
      length: 30,
      status: 'open',
    });
  });

  it('counts the days done', () => {
    expect(look({ current: 'courage', done: days(2) })).toMatchObject({
      done: 2,
      status: 'active',
      when: 'today',
    });
  });

  it('waits after three free days, and goes on with Oddquest+', () => {
    const done = days(3);

    expect(look({ current: 'courage', done }).status).toBe('paused');
    expect(look({ current: 'courage', done, isPlus: true }).status).toBe(
      'active',
    );
  });

  it('gives a free person the first days of one journey only', () => {
    const input = { current: 'courage', done: days(1), id: 'play' };

    expect(look(input).status).toBe('locked');
    expect(look({ ...input, isPlus: true }).status).toBe('open');
  });

  it('lets a free person change their mind before the first day is done', () => {
    expect(look({ current: 'courage', id: 'play' }).status).toBe('open');
  });

  it('says the next day is tomorrow once today is done', () => {
    const done = [makeEntry(0, today)];

    expect(look({ current: 'courage', done })).toMatchObject({
      done: 1,
      when: 'tomorrow',
    });
  });

  it('says tomorrow for a journey that has not begun', () => {
    expect(look({ current: 'courage', startedOn: '2026-12-29' }).when).toBe(
      'tomorrow',
    );
  });

  it('counts the days changed for what someone left out', () => {
    const { adapted, length } = look({ exclusions: ['strangers'] });

    expect(adapted).toBeGreaterThan(0);
    expect(length).toBe(30);
  });

  it('keeps the place of one that was left for another', () => {
    expect(
      look({ current: 'play', done: days(5), isPlus: true }),
    ).toMatchObject({
      done: 5,
      isCurrent: false,
      status: 'open',
      wasFinished: false,
    });
  });

  it('begins again after all of it was done', () => {
    const done = Array.from({ length: 30 }, (_, index) =>
      makeEntry(index, addDays('2026-10-01', index)),
    );

    expect(look({ done, isPlus: true })).toMatchObject({
      done: 0,
      wasFinished: true,
    });
  });

  it('waits for tomorrow once someone began to save another challenge', () => {
    const other: Entry = {
      challengeId: 'social-002',
      day: today,
      id: 'other',
      source: 'daily',
      status: 'active',
      updatedAt: 1,
    };
    const input = {
      current: 'courage',
      done: [...days(3), other],
      isPlus: true,
    };

    expect(look(input).when).toBe('today');
    expect(look({ ...input, drafts: { other: { longer: 4 } } }).when).toBe(
      'tomorrow',
    );
  });
});
