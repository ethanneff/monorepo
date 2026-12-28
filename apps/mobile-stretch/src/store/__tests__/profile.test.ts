import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { getRecap } from '@/rules/recap';
import { at, makePhone } from '../testing';

jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));

const today = '2026-12-28';

describe('what a person chose', () => {
  let store = makePhone().open();

  beforeEach(() => {
    jest.useFakeTimers({ now: at(today) });
    store = makePhone().open();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('marks when choices, paces, and the reminder changed', () => {
    expect.assertions(5);

    const { actions } = store.getState();
    const reminder = { hour: 9, minute: 0 };
    const changes = [
      () => {
        actions.setChoices({ comfort: 2, exclusions: [], interests: [] });
      },
      () => {
        actions.setStartingPace(4);
      },
      () => {
        actions.answerRecap('2026-12-21', 3);
      },
      () => {
        actions.setReminder(reminder);
      },
    ];

    for (const [index, change] of changes.entries()) {
      jest.setSystemTime(at(today, 10 + index));
      change();

      expect(store.getState().profileUpdatedAt).toBe(at(today, 10 + index));
    }

    expect(store.getState()).toMatchObject({
      choices: { comfort: 2 },
      paces: [
        { day: today, pace: 4 },
        { day: '2026-12-27', pace: 3 },
      ],
      reminder,
    });
  });

  it('turns the reminder off', () => {
    expect.assertions(1);

    const { actions } = store.getState();

    actions.setReminder({ hour: 9, minute: 0 });
    actions.setReminder(undefined);

    expect(store.getState().reminder).toBeUndefined();
  });

  it('replaces an answer that is changed and keeps the starting point', () => {
    expect.assertions(2);

    const { actions } = store.getState();

    jest.setSystemTime(at('2026-12-27', 10));
    actions.setStartingPace(5);
    actions.setStartingPace(4);
    actions.answerRecap('2026-12-21', 1);
    actions.answerRecap('2026-12-21', 2);

    const { paces } = store.getState();

    expect(paces).toStrictEqual([
      { day: '2026-12-27', pace: 4 },
      { day: '2026-12-27', pace: 2 },
    ]);
    expect(
      getRecap({
        entries: [],
        getCategory: () => undefined,
        paces,
        week: '2026-12-21',
      }).change,
    ).toBe(-2);
  });

  it('remembers onboarding, offers, the lapse, and statistics', () => {
    expect.assertions(3);

    const { actions } = store.getState();

    actions.goToStep('offer');
    actions.finishOnboarding();
    jest.setSystemTime(at(today, 12));
    actions.finishOnboarding();
    actions.showOffer('onboarding');

    expect(store.getState()).toMatchObject({
      offers: { lapseAsked: false, lastShownOn: today, recapShown: false },
      onboarding: { finishedAt: at(today), step: 'offer' },
    });

    actions.showOffer('recap');
    actions.answerLapse('price');
    actions.setStatistics(false);

    expect(store.getState()).toMatchObject({
      lapse: 'price',
      offers: { lapseAsked: true, recapShown: true },
      settings: { statistics: false },
    });

    actions.answerLapse(undefined);

    expect(store.getState().lapse).toBeUndefined();
  });

  it('keeps one first challenge, which can change until it is done', () => {
    expect.assertions(4);

    const { actions } = store.getState();
    const first = actions.startFirst('mindful-001');
    const changed = actions.startFirst('social-001');

    expect(changed).toMatchObject({
      challengeId: 'social-001',
      id: first.id,
      source: 'first',
    });

    actions.saveDraft(first.id, 'Mine');

    expect(actions.startFirst('mindful-001').challengeId).toBe('social-001');

    actions.finish(first.id, {});

    expect(actions.startFirst('mindful-001')).toMatchObject({
      challengeId: 'social-001',
      status: 'done',
    });
    expect(Object.keys(store.getState().entries)).toHaveLength(1);
  });
});
