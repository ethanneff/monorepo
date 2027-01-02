import { now } from '@shared/time';
import { create } from 'zustand';
import { getAccess } from '@/access';
import {
  DAILY,
  getRemindedOn,
  getTrialEnd,
  planReminders,
  planTrialReminder,
  TRIAL,
} from '@/reminders/plan';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { type StretchState } from '@/store/types';

type Result = 'denied' | 'failed' | 'granted';

const work: {
  isWatching: boolean;
  last: Promise<unknown>;
  /** One that waits for its turn, and will see all that changed until then. */
  next?: Promise<Result>;
} = {
  isWatching: false,
  last: Promise.resolve(),
};

/** Whether the phone took the last plan. Until it refuses one, it did. */
export const usePlanFailed = create<boolean>()(() => false);

/** Whether the phone holds the reminder that a trial is about to end. */
export const useTrialPlanned = create<boolean>()(() => false);

/** Remembers what this phone will show, and that today's has come. */
const remember = (
  plannedFor: StretchState['plannedFor'],
  remindedOn: string | undefined,
): void => {
  const old = useStretch.getState();

  if (
    old.remindedOn !== remindedOn ||
    JSON.stringify(old.plannedFor) !== JSON.stringify(plannedFor)
  ) {
    useStretch.setState({ plannedFor, remindedOn });
  }
};

const apply = async (mayAsk: boolean): Promise<Result> => {
  const { reminders } = services;
  const permission = await reminders.getPermission();

  const state = useStretch.getState();
  const entries = Object.values(state.entries);
  const time = now();
  const remindedOn = getRemindedOn(state, time);
  const daily = state.reminder
    ? planReminders({
        entries,
        now: time,
        remindedOn,
        reminder: state.reminder,
      })
    : [];
  const trial = planTrialReminder({
    entries,
    now: time,
    subscription: getAccess().subscription,
  });

  if (permission === 'denied' || (permission === 'unasked' && !mayAsk)) {
    // What nobody wants any more goes, or it comes once the phone allows it again.
    await Promise.all([
      daily.length === 0 && reminders.plan(DAILY, []),
      trial === undefined && reminders.plan(TRIAL, []),
    ]);

    return 'denied';
  }

  const plan = [...daily, ...(trial ? [trial] : [])];
  const first = plan.at(0);

  // The phone asks at the first one, so the others wait for the answer.
  if (
    permission === 'unasked' &&
    first &&
    (await reminders.setOnce(first)) === 'denied'
  ) {
    return 'denied';
  }

  const answers = await Promise.all([
    reminders.plan(DAILY, daily),
    reminders.plan(TRIAL, trial ? [trial] : []),
  ]);

  if (answers.includes('denied')) {
    return 'denied';
  }

  remember(daily.at(0)?.clock, remindedOn);
  useTrialPlanned.setState(trial !== undefined, true);

  return 'granted';
};

// One at a time, so an older plan never lands on top of a newer one.
const run = async (mayAsk: boolean): Promise<Result> => {
  if (!mayAsk && work.next) {
    return work.next;
  }

  const earlier = work.last;
  const turn = (async (): Promise<Result> => {
    await earlier;
    work.next = undefined;

    try {
      const result = await apply(mayAsk);

      usePlanFailed.setState(false, true);

      if (result === 'denied') {
        useTrialPlanned.setState(false, true);
      }

      return result;
    } catch (error) {
      services.errors.capture(error);
      usePlanFailed.setState(true, true);
      useTrialPlanned.setState(false, true);

      return 'failed';
    }
  })();

  work.last = turn;
  work.next = turn;

  return turn;
};

const getEnd = ({ access }: StretchState): number | undefined =>
  access && getTrialEnd(access.subscription);

/**
Makes the phone's planned reminders match what the person chose and did. Never
rejects and never makes the phone ask. After the first time, it follows every
change of the entries, the chosen time, and the trial by itself.
*/
export const refreshReminders = async (): Promise<void> => {
  if (!work.isWatching) {
    work.isWatching = true;
    useStretch.subscribe((state, previous) => {
      if (
        state.entries !== previous.entries ||
        state.reminder !== previous.reminder ||
        getEnd(state) !== getEnd(previous)
      ) {
        void run(false);
      }
    });
  }

  await run(false);
};

/**
The same, and the phone may ask for permission. Call it only after the person
tapped to be reminded, and after `setReminder`. Never rejects.
*/
export const turnOnReminders = (): Promise<Result> => run(true);
