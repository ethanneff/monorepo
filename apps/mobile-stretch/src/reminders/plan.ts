import { type OneTimeReminder, type Subscription } from '@shared/services';
import { getChallenge } from '@/challenges/library';
import { getLocal, getTimeAt } from '@/clock';
import { describeGains, getTrialGains } from '@/plus/getTrialGains';
import { getCancelTime } from '@/plus/storeName';
import { addDays, getDay } from '@/rules/days';
import { isFinished } from '@/rules/entries';
import { type StretchState } from '@/store/types';
import { type Entry } from '@/types';
import { categories } from '@/ui/categories';
import { afterMemory, everyday, lastDay, type ReminderText } from './texts';

const DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;
const TRIAL_NOTICE_DAYS = 2;
const EARLIEST_HOUR = 9;
const LATEST_HOUR = 20;

/** A yesterday is named on one day in three, so never two days in a row. */
const MEMORY_EVERY = 3;

/** The IDs of the daily ones start with this. */
export const DAILY = 'day-';
export const TRIAL = 'trial';

type Time = NonNullable<StretchState['reminder']>;

const getKind = (entries: Entry[], day: string): string | undefined => {
  const memory = entries.find(
    (entry) => entry.day === day && isFinished(entry),
  );
  const category = memory && getChallenge(memory.challengeId)?.category;

  return category && categories[category].title.toLowerCase();
};

// The words follow the date alone, so planning again never brings back the
// words of the day before.
const getText = (entries: Entry[], day: string): ReminderText => {
  const count = Date.parse(day) / DAY_MS;
  const kind =
    count % MEMORY_EVERY === 0 ? getKind(entries, addDays(day, -1)) : undefined;

  return kind === undefined
    ? everyday[count % everyday.length]
    : afterMemory[(count / MEMORY_EVERY) % afterMemory.length](kind);
};

/**
The last day a reminder came: today, once the time that was planned for it has
passed. Moving the time later must not bring a second one.
*/
export const getRemindedOn = (
  { plannedFor, remindedOn }: Pick<StretchState, 'plannedFor' | 'remindedOn'>,
  now: number,
): string | undefined => {
  const today = getDay(now);

  return plannedFor &&
    plannedFor.day <= today &&
    today < addDays(plannedFor.day, DAYS) &&
    getTimeAt(today, plannedFor) <= now
    ? today
    : remindedOn;
};

/** One a day until 14 go unanswered. A day that has a memory needs none. */
export const planReminders = ({
  entries,
  now,
  remindedOn,
  reminder,
}: {
  entries: Entry[];
  now: number;
  remindedOn?: string;
  reminder: Time;
}): OneTimeReminder[] => {
  const today = getDay(now);
  const isOver =
    today === remindedOn ||
    getTimeAt(today, reminder) <= now ||
    entries.some((entry) => entry.day === today && isFinished(entry));
  const first = isOver ? addDays(today, 1) : today;

  return Array.from({ length: DAYS }, (_, index) => {
    const day = addDays(first, index);

    return {
      at: getTimeAt(day, reminder),
      clock: { day, ...reminder },
      id: `${DAILY}${day}`,
      ...(index === DAYS - 1 ? lastDay : getText(entries, day)),
    };
  });
};

/** When a trial becomes a paid plan, if it will. */
export const getTrialEnd = ({
  endsAt,
  isActive,
  isTrial,
  willRenew,
}: Subscription): number | undefined =>
  isActive && isTrial && willRenew ? endsAt : undefined;

/** Two days before the store charges, or a little earlier than a night. */
export const getTrialNotice = (endsAt: number): number => {
  const { day: end, ...clock } = getLocal(endsAt);
  const notice = addDays(end, -TRIAL_NOTICE_DAYS);
  const evening = { hour: LATEST_HOUR, minute: 0 };

  if (clock.hour < EARLIEST_HOUR) {
    return getTimeAt(addDays(notice, -1), evening);
  }

  return getTimeAt(notice, clock.hour < LATEST_HOUR ? clock : evening);
};

/** The reminder that a free trial is about to become a paid plan. */
export const planTrialReminder = ({
  entries = [],
  now,
  subscription,
}: {
  /** To say what the trial gave so far. */
  entries?: Entry[];
  now: number;
  subscription: Subscription;
}): OneTimeReminder | undefined => {
  const endsAt = getTrialEnd(subscription);

  if (endsAt === undefined) {
    return undefined;
  }

  const { day: end } = getLocal(endsAt);
  const at = getTrialNotice(endsAt);
  const day = new Date(`${end}T00:00:00Z`).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
    weekday: 'long',
  });

  const gains = describeGains(getTrialGains(entries, endsAt));
  const sum = gains === undefined ? '' : ` So far: ${gains}.`;

  return at > now
    ? {
        at,
        // The sum comes last, because a phone cuts what is long.
        body: `Then your paid plan starts. To keep it, do nothing. To cancel, open You in Oddquest ${getCancelTime()}.${sum}`,
        id: TRIAL,
        title: `Your free trial ends ${day}`,
      }
    : undefined;
};
