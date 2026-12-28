import { describe, expect, it } from '@jest/globals';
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
  exclusions = [],
  id = 'courage',
  isPlus = false,
  startedOn = '2026-12-01',
}: {
  current?: string;
  done?: Entry[];
  exclusions?: Exclusion[];
  id?: string;
  isPlus?: boolean;
  startedOn?: string;
}) =>
  getJourneyView(
    {
      choices: { comfort: 2, exclusions, interests: [] },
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

  it('waits after three free days, and goes on with Stretch+', () => {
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

  it('remembers days done before, after the journey ended', () => {
    expect(look({ done: days(5), isPlus: true })).toMatchObject({
      before: 5,
      done: 0,
      status: 'open',
    });
  });
});
