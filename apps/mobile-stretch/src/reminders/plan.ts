import { type OneTimeReminder, type Subscription } from '@shared/services';
import { getChallenge } from '@/challenges/library';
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

const getTime = (day: string, { hour, minute }: Time): number => {
  const [year, month, date] = day.split('-').map(Number);

  return new Date(year, month - 1, date, hour, minute).getTime();
};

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

/** One a day until 14 go unanswered. A day that has a memory needs none. */
export const planReminders = ({
  entries,
  now,
  reminder,
}: {
  entries: Entry[];
  now: number;
  reminder: Time;
}): OneTimeReminder[] => {
  const today = getDay(now);
  const isOver =
    getTime(today, reminder) <= now ||
    entries.some((entry) => entry.day === today && isFinished(entry));
  const first = isOver ? addDays(today, 1) : today;

  return Array.from({ length: DAYS }, (_, index) => {
    const day = addDays(first, index);

    return {
      at: getTime(day, reminder),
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
export const planTrialReminder = ({
  now,
  subscription,
}: {
  now: number;
  subscription: Subscription;
}): OneTimeReminder | undefined => {
  const endsAt = getTrialEnd(subscription);

  if (endsAt === undefined) {
    return undefined;
  }

  const date = new Date(endsAt);

  date.setDate(date.getDate() - TRIAL_NOTICE_DAYS);

  if (date.getHours() < EARLIEST_HOUR) {
    date.setDate(date.getDate() - 1);
    date.setHours(LATEST_HOUR, 0, 0, 0);
  } else if (date.getHours() >= LATEST_HOUR) {
    date.setHours(LATEST_HOUR, 0, 0, 0);
  }

  const day = new Date(endsAt).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
  });

  return date.getTime() > now
    ? {
        at: date.getTime(),
        body: `Then your paid plan starts. To keep it, do nothing. To cancel, open You in Stretch ${getCancelTime()}.`,
        id: TRIAL,
        title: `Your free trial ends ${day}`,
      }
    : undefined;
};
