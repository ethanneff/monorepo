import { type OneTimeReminder } from '@shared/services';
import { getAccess } from '@/access';
import { now } from '@/clock';
import {
  DAILY,
  getTrialEnd,
  planReminders,
  planTrialReminder,
  TRIAL,
} from '@/reminders/plan';
import { services } from '@/services';
import { useStretch } from '@/store/store';
import { type StretchState } from '@/store/types';

type Result = 'denied' | 'failed' | 'granted';

const work: { isWatching: boolean; last: Promise<unknown> } = {
  isWatching: false,
  last: Promise.resolve(),
};

const makePlan = (): OneTimeReminder[] => {
  const { entries, reminder } = useStretch.getState();
  const trial = planTrialReminder({
    entries: Object.values(entries),
    now: now(),
    subscription: getAccess().subscription,
  });

  return [
    ...(reminder
      ? planReminders({ entries: Object.values(entries), now: now(), reminder })
      : []),
    ...(trial ? [trial] : []),
  ];
};

const apply = async (mayAsk: boolean): Promise<Result> => {
  const { reminders } = services;
  const permission = await reminders.getPermission();

  if (permission === 'denied' || (permission === 'unasked' && !mayAsk)) {
    return 'denied';
  }

  const plan = makePlan();
  const first = plan.at(0);

  // The phone asks at the first one, so the others wait for the answer.
  if (
    permission === 'unasked' &&
    first &&
    (await reminders.setOnce(first)) === 'denied'
  ) {
    return 'denied';
  }

  await Promise.all([reminders.cancelAll(DAILY), reminders.cancel(TRIAL)]);
  await Promise.all(plan.map((reminder) => reminders.setOnce(reminder)));

  return 'granted';
};

// One at a time, so an older plan never lands on top of a newer one.
const run = async (mayAsk: boolean): Promise<Result> => {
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
