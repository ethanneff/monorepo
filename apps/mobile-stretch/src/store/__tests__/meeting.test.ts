import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { makeEntry } from '@/rules/testing';
import { selectToday } from '../selectors';
import { getSettings, getUnsentSettings } from '../settings';
import { at, makePhone } from '../testing';
import { type Settings } from '../types';

const today = '2026-12-28';

const journey = { id: 'courage', startedOn: '2026-12-20' };
const theirs: Settings = {
  comfort: { at: 10, value: 3 },
  finishedAt: { at: 5, value: 5 },
  'hard.seeing': { at: 10, value: true },
  'interests.social': { at: 10, value: true },
  journey: { at: 10, value: journey },
  'paces.2026-12-13': { at: 10, value: 3 },
  'paces.start': { at: 1, value: { day: '2026-12-01', pace: 5 } },
  reminder: { at: 0, value: null },
  seed: { at: 5, value: 'theirs' },
};

/** A phone that has met the account. */
const openMet = () => {
  const phone = makePhone().open();

  phone.getState().actions.openAccount('ann');
  phone.getState().actions.mergeRemote({ entries: [], settings: theirs });

  return phone;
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
    get().actions.mergeRemote({ entries: [], settings: theirs });

    expect(get()).toMatchObject({
      choices: { comfort: 3, exclusions: [], interests: ['social'] },
      journey,
      paces: [
        { day: '2026-12-01', pace: 5 },
        { day: '2026-12-13', pace: 3 },
        { day: '2026-12-27', pace: 2 },
      ],
      seed: 'theirs',
    });
    // The pick made with the old seed gives way to the account's.
    expect(get().entries).not.toHaveProperty(id);
    // Only the answer the account lacks is sent.
    expect(Object.keys(getUnsentSettings(get()))).toStrictEqual([
      'paces.2026-12-27',
    ]);
  });

  it('shows the challenge the other phone shows', () => {
    expect.assertions(1);

    const other = makePhone().open().getState();

    other.actions.startJourney('courage', true);

    const entry = other.actions.openToday(true);

    get().actions.openAccount('ann');
    get().actions.mergeRemote({
      entries: [entry],
      settings: { ...theirs, seed: { at: 5, value: other.seed } },
    });

    expect(selectToday(get(), today)).toMatchObject({
      challengeId: entry.challengeId,
      id: entry.id,
    });
  });

  it('skips onboarding when the account finished it', () => {
    expect.assertions(1);

    get().actions.openAccount('ann');
    get().actions.mergeRemote({ entries: [], settings: theirs });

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
      settings: {
        ...theirs,
        finishedAt: { at: 0, value: null },
        seed: { at: 0, value: 'zzz' },
      },
    });

    expect(get().seed).toBe(seed);
    expect(get().paces).toMatchObject([{ day: today, pace: 2 }, { pace: 3 }]);
  });

  it('keeps a reminder just chosen here, when the account never had one', () => {
    get().actions.setReminder({ hour: 8, minute: 0 });
    get().actions.openAccount('ann');
    get().actions.mergeRemote({ entries: [], settings: theirs });

    expect(get().reminder).toStrictEqual({ hour: 8, minute: 0 });
  });

  describe('after that', () => {
    it('keeps the changes of both phones, whoever syncs first', () => {
      const [first, second] = [openMet(), openMet()].map(
        (phone) => phone.getState,
      );

      // One is offline, and the other changes something else later.
      first().actions.setChoices({
        ...first().choices,
        exclusions: ['physical'],
        interests: [],
      });
      first().actions.startJourney('noticing', true);
      jest.setSystemTime(at(today, 11));
      second().actions.setChoices({
        ...second().choices,
        exclusions: ['spending'],
        hasJob: true,
      });
      second().actions.setReminder({ hour: 19, minute: 0 });

      const [early, late] = [first(), second()].map((state) =>
        getSettings(state),
      );

      first().actions.mergeRemote({ entries: [], settings: late });
      second().actions.mergeRemote({ entries: [], settings: early });

      for (const state of [first(), second()]) {
        expect(state).toMatchObject({
          choices: { comfort: 3, hasJob: true, interests: [] },
          journey: { id: 'noticing' },
          reminder: { hour: 19, minute: 0 },
        });
        expect(
          state.choices.exclusions.toSorted((a, b) => a.localeCompare(b)),
        ).toStrictEqual(['physical', 'spending']);
      }

      expect(getSettings(first())).toStrictEqual(getSettings(second()));
    });

    it('lets something be turned off everywhere', () => {
      const phone = openMet().getState;

      phone().actions.setReminder({ hour: 9, minute: 0 });
      jest.setSystemTime(at(today, 11));
      phone().actions.mergeRemote({
        entries: [],
        settings: {
          ...getSettings(phone()),
          'interests.social': { at: at(today, 10), value: false },
          journey: { at: at(today, 10), value: null },
          reminder: { at: at(today, 10), value: null },
        },
      });

      expect(phone().reminder).toBeUndefined();
      expect(phone().journey).toBeUndefined();
      expect(phone().choices.interests).toStrictEqual([]);
    });

    it('sends only what the account has not heard', () => {
      const { getState } = openMet();

      expect(getUnsentSettings(getState())).toStrictEqual({});

      getState().actions.setChoices({ ...getState().choices, hard: [] });

      expect(getUnsentSettings(getState())).toStrictEqual({
        'hard.seeing': { at: at(today), value: false },
      });
    });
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
