import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { forgetHeld, startAnalytics, track } from '../analytics';
import { challenges } from '../challenges/library';
import { now, setClockOffset } from '../clock';
import { config } from '../config';
import { addDays, getDay } from '../rules/days';
import { services } from '../services';
import { type Events } from '../services.types';
import { useStretch } from '../store/store';

const send = jest.spyOn(services.analytics, 'track');
const enable = jest.spyOn(services.analytics, 'setEnabled');
const forget = jest.spyOn(services.analytics, 'forget');

const actions = () => useStretch.getState().actions;

const setStatistics = (statistics: boolean) => {
  actions().setStatistics(statistics);
};

const [{ category, id }] = challenges;
const challenge = { category, challenge_id: id };

/** One of each, with everything it can carry. */
const events: Required<Events> = {
  challenge_finished: { ...challenge, source: 'journey' },
  challenge_swapped: challenge,
  lapse_answered: { reason: 'unused' },
  offer_closed: { feature: 'search', plan: 'none', trigger: 'feature' },
  offer_viewed: { feature: 'swaps', plan: 'year', trigger: 'feature' },
  onboarding_step_finished: { step: 'pace' },
  purchase_cancelled: { plan: 'month', trigger: 'recap' },
  purchase_failed: { plan: 'month', trigger: 'recap' },
  purchase_finished: { plan: 'month', trigger: 'recap' },
  purchase_pending: { plan: 'year', trigger: 'feature' },
  purchase_started: { plan: 'year', trigger: 'onboarding' },
  recap_shared: { active_days: 5 },
  recap_viewed: { active_days: 5 },
  reflection_answered: challenge,
  restore_finished: { plan: 'none' },
  trial_started: { plan: 'year', trigger: 'onboarding' },
};

/** Starts the way the app does for someone who has not answered. */
const waitForAnswer = () => {
  useStretch.setState({ settings: {} });

  return startAnalytics();
};

const names = Object.keys(events) as (keyof Events)[];

describe('analytics', () => {
  beforeEach(() => {
    forgetHeld();
    setClockOffset(0);
    actions().removeAll();
    setStatistics(true);
  });

  it.each(names)('sends %s once, as it is', (name) => {
    track(name, events[name]);

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(name, { ...events[name], day_number: 0 });
  });

  it.each(names)('lets nothing a person wrote into %s', (name) => {
    const written = Object.fromEntries(
      Object.keys(events[name]).map((key) => [key, 'marker-word']),
    ) as Events[typeof name];

    track(name, written);

    expect(send).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(send.mock.calls)).not.toContain('marker-word');
  });

  it('counts the days since the first visit by the calendar', () => {
    const { id: entryId } = actions().startFirst(id);

    actions().finish(entryId, { longer: 4, note: 'marker-word' });
    setClockOffset(30 * 86_400_000);
    actions().openToday(false);
    track('recap_viewed', { active_days: 4 });

    expect(send).toHaveBeenCalledWith('recap_viewed', {
      active_days: 4,
      day_number: 30,
    });
  });

  it('never counts below zero when the clock goes back', () => {
    useStretch.setState({
      paces: [{ day: addDays(getDay(now()), 3), pace: 3 }],
    });
    track('recap_viewed', { active_days: 4 });

    expect(send).toHaveBeenCalledWith('recap_viewed', {
      active_days: 4,
      day_number: 0,
    });
  });

  it('sends nothing once statistics are off', () => {
    setStatistics(false);
    track('recap_viewed', { active_days: 4 });

    expect(send).not.toHaveBeenCalled();
  });

  describe.each(['development', 'staging'])('in a %s build', (environment) => {
    beforeEach(() => {
      config.environment = environment;
    });

    afterEach(() => {
      config.environment = 'production';
    });

    it('sends nothing, also after a yes', () => {
      track('recap_viewed', { active_days: 4 });

      expect(send).not.toHaveBeenCalled();
    });

    it('turns the services off, also when they were on before', () => {
      startAnalytics()();

      expect(enable.mock.calls).toStrictEqual([[false]]);
    });

    it('keeps the services off when someone says yes', () => {
      const stop = waitForAnswer();

      track('recap_viewed', { active_days: 4 });
      setStatistics(true);
      stop();

      expect(enable.mock.calls).toStrictEqual([[false], [false]]);
      expect(send).not.toHaveBeenCalled();
    });
  });

  describe('before someone answers', () => {
    it('sends nothing, and leaves the services off', () => {
      const stop = waitForAnswer();

      track('recap_viewed', { active_days: 4 });
      stop();

      expect(enable.mock.calls).toStrictEqual([[false]]);
      expect(send).not.toHaveBeenCalled();
    });

    it('sends what happened once they say yes, in order and only once', () => {
      const stop = waitForAnswer();

      track('onboarding_step_finished', { step: 'welcome' });
      track('challenge_swapped', challenge);
      setStatistics(true);
      setStatistics(false);
      setStatistics(true);
      stop();

      expect(send.mock.calls).toStrictEqual([
        ['onboarding_step_finished', { day_number: 0, step: 'welcome' }],
        ['challenge_swapped', { ...challenge, day_number: 0 }],
      ]);
      expect(enable.mock.invocationCallOrder[1]).toBeLessThan(
        send.mock.invocationCallOrder[0],
      );
    });

    it('drops what happened once they say no', () => {
      const stop = waitForAnswer();

      track('recap_viewed', { active_days: 4 });
      setStatistics(false);
      setStatistics(true);
      stop();

      expect(send).not.toHaveBeenCalled();
    });

    it('drops what happens after a no, also when a yes follows', () => {
      const stop = waitForAnswer();

      setStatistics(false);
      track('recap_viewed', { active_days: 4 });
      setStatistics(true);
      stop();

      expect(send).not.toHaveBeenCalled();
    });

    it('drops what happened when everything is deleted', () => {
      const stop = waitForAnswer();

      track('recap_viewed', { active_days: 4 });
      forgetHeld();
      setStatistics(true);
      stop();

      expect(send).not.toHaveBeenCalled();
    });
  });

  it('turns the services on and off with the setting', () => {
    setStatistics(false);
    const stop = startAnalytics();

    expect(enable).toHaveBeenLastCalledWith(false);

    setStatistics(true);

    expect(enable).toHaveBeenLastCalledWith(true);

    stop();
    setStatistics(false);

    expect(enable).toHaveBeenCalledTimes(2);
  });

  describe('when the answer is gone, for the next person', () => {
    it('forgets the last one and stops counting', () => {
      const stop = startAnalytics();

      useStretch.setState({ settings: {} });
      track('recap_viewed', { active_days: 4 });
      stop();

      expect(forget).toHaveBeenCalledTimes(1);
      expect(send).not.toHaveBeenCalled();
    });

    it('never sends what happened to the last one', () => {
      const stop = waitForAnswer();

      track('recap_viewed', { active_days: 4 });
      useStretch.setState({ settings: {} });
      setStatistics(true);
      stop();

      expect(forget).toHaveBeenCalledTimes(1);
      expect(send).not.toHaveBeenCalled();
    });

    it('forgets nobody while the same person goes on', () => {
      const stop = waitForAnswer();

      actions().goToStep('pace');
      setStatistics(true);
      stop();

      expect(forget).not.toHaveBeenCalled();
    });
  });

  it('stays off after everything is deleted', () => {
    setStatistics(false);
    const stop = startAnalytics();

    actions().removeAll();
    stop();

    expect(enable.mock.calls).toStrictEqual([[false]]);
  });
});
