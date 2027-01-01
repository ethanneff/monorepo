import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { getRecap } from '@/rules/recap';
import { selectLapseShown } from '../selectors';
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

  it('marks when each choice, pace, and reminder changed, and only that', () => {
    expect.assertions(6);

    const { actions } = store.getState();
    const reminder = { hour: 9, minute: 0 };
    const changes: [string[], () => void][] = [
      [
        ['comfort', 'exclusions.physical'],
        () => {
          actions.setChoices({
            comfort: 2,
            exclusions: ['physical'],
            interests: [],
          });
        },
      ],
      [
        ['paces.start'],
        () => {
          actions.setStartingPace(4);
        },
      ],
      [
        ['paces.2026-12-27'],
        () => {
          actions.answerRecap('2026-12-21', 3);
        },
      ],
      [
        ['reminder'],
        () => {
          actions.setReminder(reminder);
        },
      ],
      [
        ['hard.hearing', 'hard.seeing'],
        () => {
          actions.setChoices({
            ...store.getState().choices,
            hard: ['seeing', 'hearing'],
          });
        },
      ],
    ];

    for (const [index, [keys, change]] of changes.entries()) {
      const time = at(today, 10 + index);

      jest.setSystemTime(time);
      change();

      expect(
        Object.entries(store.getState().changedAt)
          .filter(([, changedAt]) => changedAt === time)
          .map(([key]) => key)
          .sort((a, b) => a.localeCompare(b)),
      ).toStrictEqual(keys);
    }

    expect(store.getState()).toMatchObject({
      choices: { comfort: 2, hard: ['seeing', 'hearing'] },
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

  it('replaces a first answer that is changed, without a starting point', () => {
    expect.assertions(3);

    const { actions } = store.getState();

    actions.answerRecap('2026-12-21', 1);
    actions.answerRecap('2026-12-21', 2);

    expect(store.getState().paces).toMatchObject([
      { day: '2026-12-27', pace: 2 },
    ]);

    actions.answerRecap('2026-12-28', 4);
    actions.answerRecap('2026-12-21', 3);

    expect(store.getState().paces).toMatchObject([
      { day: '2026-12-27', pace: 3 },
      { day: '2027-01-03', pace: 4 },
    ]);

    actions.setStartingPace(5);

    expect(store.getState().paces.map(({ pace }) => pace)).toStrictEqual([
      5, 3, 4,
    ]);
  });

  it('gives every change a later time, even when the clock goes back', () => {
    expect.assertions(1);

    const { actions } = store.getState();

    actions.setReminder({ hour: 9, minute: 0 });
    jest.setSystemTime(at('2026-12-20'));
    actions.setReminder({ hour: 10, minute: 0 });
    actions.setReminder(undefined);

    expect(store.getState().changedAt.reminder).toBe(at(today) + 2);
  });

  it('marks when onboarding ends and a journey starts, for other phones', () => {
    expect.assertions(2);

    const { actions } = store.getState();

    actions.finishOnboarding();
    jest.setSystemTime(at(today, 10));
    actions.finishOnboarding();

    expect(store.getState().changedAt).toStrictEqual({
      finishedAt: at(today),
      seed: at(today),
    });

    actions.startJourney('courage', false);

    expect(store.getState().changedAt.journey).toBe(at(today, 10));
  });

  it('remembers onboarding, offers, the lapse, and statistics', () => {
    expect.assertions(2);

    const { actions } = store.getState();

    actions.goToStep('offer');
    actions.finishOnboarding();
    jest.setSystemTime(at(today, 12));
    actions.finishOnboarding();
    actions.showOffer('onboarding');

    expect(store.getState()).toMatchObject({
      offers: { lastShownOn: today, recapShown: false },
      onboarding: { finishedAt: at(today), step: 'offer' },
    });

    actions.showOffer('recap');
    actions.answerLapse('price');
    actions.setStatistics(false);

    expect(store.getState()).toMatchObject({
      lapse: 'price',
      offers: { recapShown: true },
      settings: { statistics: false },
    });
  });

  it('shows the end of Oddquest+ once for each plan that ended', () => {
    const endAt = (endsAt: number) => {
      store.setState({
        access: {
          checkedAt: endsAt,
          subscription: {
            endsAt,
            isActive: false,
            isTrial: false,
            willRenew: false,
          },
        },
      });
    };

    expect(selectLapseShown(store.getState())).toBe(false);

    endAt(1);
    store.getState().actions.showLapse();
    store.getState().actions.answerLapse('price');

    expect(selectLapseShown(store.getState())).toBe(true);

    endAt(2);

    expect(selectLapseShown(store.getState())).toBe(false);
    expect(store.getState().lapse).toBe('price');
  });

  it('keeps a reminder time that is not on yet, until it is', () => {
    const phone = makePhone();
    const evening = { hour: 19, minute: 0 };

    phone.open().getState().actions.setReminderDraft(evening);

    const { actions, ...reopened } = phone.open().getState();

    expect(reopened).toMatchObject({ reminderDraft: evening });
    expect(reopened.reminder).toBeUndefined();

    actions.setReminder(evening);

    const { reminder, reminderDraft } = phone.open().getState();

    expect(reminder).toStrictEqual(evening);
    expect(reminderDraft).toBeUndefined();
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

    actions.saveDraft(first.id, { note: 'Mine' });

    expect(actions.startFirst('mindful-001').challengeId).toBe('social-001');

    actions.finish(first.id, {});

    expect(actions.startFirst('mindful-001')).toMatchObject({
      challengeId: 'social-001',
      status: 'done',
    });
    expect(Object.keys(store.getState().entries)).toHaveLength(1);
  });
});
