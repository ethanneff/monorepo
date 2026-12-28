import { getChallenge } from '@/challenges/library';
import { now as getNow } from '@/clock';
import { addDays, getDay, getWeekStart } from '@/rules/days';
import { isFinished } from '@/rules/entries';
import { getMeter, getPoints } from '@/rules/points';
import { getStreak, type Streak } from '@/rules/streak';
import { type Category, type Entry } from '@/types';
import { hasDraft } from './entries';
import { type StretchState } from './types';

const SUNDAY = 6;
const RECAP_HOUR = 17;

type Entries = StretchState['entries'];

// A screen that reads a new object on every look would never stop drawing.
const remember = <Input extends unknown[], Result>(
  compute: (...input: Input) => Result,
): ((...input: Input) => Result) => {
  const memory: { last?: { input: Input; result: Result } } = {};

  return (...input) => {
    const { last } = memory;

    if (last?.input.every((value, index) => value === input[index])) {
      return last.result;
    }

    const result = compute(...input);

    memory.last = { input, result };

    return result;
  };
};

const compareNewest = (a: Entry, b: Entry): number =>
  b.day.localeCompare(a.day) || (b.finishedAt ?? 0) - (a.finishedAt ?? 0);

const getDone = remember((entries: Entries): Entry[] =>
  Object.values(entries).filter(isFinished).sort(compareNewest),
);

const getExtras = remember((entries: Entries, today: string): Entry[] =>
  Object.values(entries).filter(
    ({ day, source }) => day === today && source === 'extra',
  ),
);

const findOpenDrafts = remember(
  (entries: Entries, drafts: StretchState['drafts'], today: string): Entry[] =>
    Object.values(entries)
      .filter(
        ({ day, id, status }) =>
          status === 'active' && day < today && hasDraft({ drafts }, id),
      )
      .sort(compareNewest),
);

const getCurrentStreak = remember((entries: Entries, today: string): Streak =>
  getStreak(Object.values(entries), today),
);

const getCategoryPoints = remember(
  (entries: Entries): Record<Category, number> => {
    const points: Record<Category, number> = {
      adventurous: 0,
      creative: 0,
      mindful: 0,
      reflective: 0,
      social: 0,
    };

    for (const entry of Object.values(entries)) {
      const category = getChallenge(entry.challengeId)?.category;

      if (category) {
        points[category] += getPoints(entry);
      }
    }

    return points;
  },
);

// The daily pick or a journey's day. One that was deleted after it was done
// still counts, because the day has had its challenge.
export const selectToday = (
  { entries }: Pick<StretchState, 'entries'>,
  today: string,
): Entry | undefined => {
  const found = Object.values(entries).filter(
    ({ day, source, status }) =>
      day === today &&
      (source === 'daily' || source === 'journey') &&
      status !== 'swapped',
  );

  return found.find(({ status }) => status === 'done') ?? found.at(0);
};

/** Every extra started today, in the order they were started. */
export const selectExtras = (state: StretchState, today: string): Entry[] =>
  getExtras(state.entries, today);

/** Open entries from earlier days that have a draft, newest first. */
export const getOpenDrafts = ({
  drafts,
  entries,
}: Pick<StretchState, 'drafts' | 'entries'>): Entry[] =>
  findOpenDrafts(entries, drafts, getDay(getNow()));

/** Memories, newest first. */
export const selectDone = (state: StretchState): Entry[] =>
  getDone(state.entries);

export const selectStreak = (state: StretchState, today: string): Streak =>
  getCurrentStreak(state.entries, today);

export const selectCategoryPoints = (
  state: StretchState,
): Record<Category, number> => getCategoryPoints(state.entries);

export const selectMeter = (state: StretchState, today: string): number =>
  getMeter(Object.values(state.entries), today);

/** The week (its Monday) whose recap is waiting to be shown, if any. */
export const selectRecapDue = (
  { entries, recapWeek = '' }: StretchState,
  now: number,
): string | undefined => {
  const today = getDay(now);
  const start = getWeekStart(today);
  const isReady =
    today === addDays(start, SUNDAY) && new Date(now).getHours() >= RECAP_HOUR;
  const week = isReady ? start : addDays(start, -7);
  const isActive = Object.values(entries).some(
    (entry) =>
      isFinished(entry) && entry.day >= week && entry.day <= addDays(week, 6),
  );

  // One shown while the clock was ahead says nothing about this week.
  const wasShown = week <= recapWeek && recapWeek <= start;

  return isActive && !wasShown ? week : undefined;
};

const findUnsent = remember(
  (entries: Entries, synced: StretchState['synced']): Entry[] =>
    Object.values(entries).filter(
      ({ id, updatedAt }) =>
        !Object.hasOwn(synced.entries, id) || synced.entries[id] !== updatedAt,
    ),
);

/** What the account does not have yet. */
export const selectUnsent = ({
  entries,
  synced,
}: Pick<StretchState, 'entries' | 'synced'>): Entry[] =>
  findUnsent(entries, synced);
