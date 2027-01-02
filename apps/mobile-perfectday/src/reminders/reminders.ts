import { now } from '@shared/time';
import { services } from '@/services';
import { useDay } from '@/store/store';
import { planReminders, planTrialEnd, PREFIX, TRIAL } from './plan';

type Result = 'denied' | 'failed' | 'granted';

const work: { isWatching: boolean; last: Promise<unknown> } = {
  isWatching: false,
  last: Promise.resolve(),
};

const apply = async (mayAsk: boolean): Promise<Result> => {
  const { reminders } = services;
  const permission = await reminders.getPermission();

  if (permission === 'denied' || (permission === 'unasked' && !mayAsk)) {
    return 'denied';
  }

  const plan = planReminders(useDay.getState(), now());
  const trial = planTrialEnd(useDay.getState(), now());
  const first = [...trial, ...plan].at(0);

  // The phone asks at the first one, so the others wait for the answer.
  if (
    permission === 'unasked' &&
    first &&
    (await reminders.setOnce(first)) === 'denied'
  ) {
    return 'denied';
  }

  await reminders.plan(TRIAL, trial);

  return reminders.plan(PREFIX, plan);
};

/** One at a time, so an older plan never lands on top of a newer one. */
const run = (mayAsk: boolean): Promise<Result> => {
  const earlier = work.last;
  const turn = (async (): Promise<Result> => {
    await earlier;

    try {
      return await apply(mayAsk);
    } catch (error) {
      services.errors.capture(error);

      return 'failed';
    }
  })();

  work.last = turn;

  return turn;
};

/**
Makes the phone's planned reminders match the blocks. Never makes the phone ask.
After the first time it follows every change by itself.
*/
export const refreshReminders = async (): Promise<void> => {
  if (!work.isWatching) {
    work.isWatching = true;
    useDay.subscribe((state, previous) => {
      if (
        state.blocks !== previous.blocks ||
        state.plus !== previous.plus ||
        state.profiles !== previous.profiles ||
        state.steps !== previous.steps ||
        state.ticks !== previous.ticks
      ) {
        void run(false);
      }
    });
  }

  await run(false);
};

/** The same, and the phone may ask. Only after someone wanted a reminder. */
export const turnOnReminders = (): Promise<Result> => run(true);
