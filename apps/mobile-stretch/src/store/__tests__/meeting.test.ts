import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { makeEntry } from '@/rules/testing';
import { getProfile } from '../profile';
import { selectToday } from '../selectors';
import { at, makePhone } from '../testing';
import { type Profile } from '../types';

const today = '2026-12-28';

const theirs: Profile = {
  choices: { comfort: 3, exclusions: [], interests: ['social'] },
  finishedAt: 5,
  journey: { id: 'courage', startedOn: '2026-12-20' },
  paces: [
    { day: '2026-12-01', pace: 5 },
    { day: '2026-12-13', pace: 3 },
  ],
  prefersEasier: true,
  seed: 'theirs',
  updatedAt: 10,
};

describe('a phone that meets an account', () => {
  let store = makePhone().open();

  const get = () => store.getState();

  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    store = makePhone().open();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('continues its journey, with its seed, even after a newer start here', () => {
    expect.assertions(3);

    get().actions.setStartingPace(1);
    get().actions.answerRecap('2026-12-21', 2);
    get().actions.finishOnboarding();

    const { id } = get().actions.openToday(true);

    get().actions.openAccount('ann');
    get().actions.mergeRemote({ entries: [], profile: theirs });

    expect(get()).toMatchObject({
      choices: theirs.choices,
      journey: theirs.journey,
      paces: [...theirs.paces, { day: '2026-12-27', pace: 2 }],
      seed: 'theirs',
    });
    // The pick made with the old seed gives way to the account's.
    expect(get().entries).not.toHaveProperty(id);
    expect(get().profileUpdatedAt).toBeGreaterThan(at(today));
  });

  it('shows the challenge the other phone shows', () => {
    expect.assertions(1);

    const other = makePhone().open().getState();

    other.actions.startJourney('courage', true);

    const entry = other.actions.openToday(true);

    get().actions.openAccount('ann');
    get().actions.mergeRemote({
      entries: [entry],
      profile: { ...theirs, seed: other.seed },
    });

    expect(selectToday(get(), today)).toMatchObject({
      challengeId: entry.challengeId,
      id: entry.id,
    });
  });

  it('skips onboarding when the account finished it', () => {
    expect.assertions(1);

    get().actions.openAccount('ann');
    get().actions.mergeRemote({ entries: [], profile: theirs });

    expect(get().onboarding.finishedAt).toBe(5);
  });

  it('keeps its own choices when the account never finished onboarding', () => {
    expect.assertions(2);

    get().actions.setStartingPace(2);
    get().actions.finishOnboarding();

    const { seed } = get();

    get().actions.openAccount('ann');
    get().actions.mergeRemote({
      entries: [],
      profile: {
        ...theirs,
        finishedAt: undefined,
        updatedAt: at(today, 20),
      },
    });

    expect(get().seed).toBe(seed);
    expect(get().profileUpdatedAt).toBe(at(today, 20) + 1);
  });

  it('later takes the newest profile, and keeps every recap answer', () => {
    expect.assertions(2);

    get().actions.openAccount('ann');
    get().actions.mergeRemote({ entries: [], profile: theirs });
    get().actions.answerRecap('2026-12-21', 2);

    const mine = getProfile(get());

    get().actions.mergeRemote({
      entries: [],
      profile: {
        ...theirs,
        paces: [...theirs.paces, { day: '2026-12-20', pace: 4 }],
        updatedAt: mine.updatedAt - 1,
      },
    });

    expect(get().paces.map(({ day }) => day)).toStrictEqual([
      '2026-12-01',
      '2026-12-13',
      '2026-12-20',
      '2026-12-27',
    ]);
    expect(get().profileUpdatedAt).toBe(mine.updatedAt + 1);
  });

  it('says when a photo is on the other phone, and counts it', () => {
    expect.assertions(2);

    const entry = makeEntry(today, { id: 'a', photoElsewhere: true });

    get().actions.mergeRemote({ entries: [entry] });

    expect(get().entries.a.photoElsewhere).toBe(true);

    store.setState({
      entries: { a: makeEntry(today, { id: 'a', photo: 'a.png' }) },
    });
    get().actions.mergeRemote({ entries: [{ ...entry, updatedAt: 1 }] });

    expect(get().entries.a).not.toHaveProperty('photoElsewhere');
  });
});
