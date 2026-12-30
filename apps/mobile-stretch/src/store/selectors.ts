import { getChallenge } from '@/challenges/library';
import { ERRAND_DAYS } from '@/challenges/pickErrand';
import { getLocal } from '@/clock';
import { addDays, getWeekStart } from '@/rules/days';
import { isFinished } from '@/rules/entries';
import { getMeter, getNewDays } from '@/rules/meter';
import { getPoints } from '@/rules/points';
import { getStreak, type Streak } from '@/rules/streak';
import { type Category, type Entry } from '@/types';
import { canFinish, hasDraft } from './entries';
import { type StretchState } from './types';

const SUNDAY = 6;
const LAST_START = 3;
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
    (entry) =>
      entry.day === today &&
      entry.source === 'extra' &&
      // One that was put back or deleted leaves its place free.
      entry.deletedAt === undefined,
  ),
);

/** The last day a challenge can be done on. One for an errand waits longer. */
const getLastDay = ({ day, source }: Entry): string =>
  source === 'errand' ? addDays(day, ERRAND_DAYS - 1) : day;

const findOpenDrafts = remember(
  (entries: Entries, drafts: StretchState['drafts'], today: string): Entry[] =>
    Object.values(entries)
      .filter(
        (entry) =>
          canFinish({ drafts, entries }, entry.id) &&
          hasDraft({ drafts }, entry.id) &&
          (getLastDay(entry) < today ||
            entry.status === 'swapped' ||
            entry.deletedAt !== undefined),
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

const isMain = ({ source }: Entry): boolean =>
  source === 'daily' || source === 'journey';

const compareLatest = (a: Entry, b: Entry): number => b.updatedAt - a.updatedAt;

// The daily pick or a journey's day. One whose memory was deleted no longer
// counts, so the day can be done again. An undone swap leaves two open ones, and
// the one that was brought back changed last.
export const selectToday = (
  { entries }: Pick<StretchState, 'entries'>,
  today: string,
): Entry | undefined => {
  const found = Object.values(entries)
    .filter(
      (entry) =>
        entry.day === today &&
        isMain(entry) &&
        entry.status !== 'swapped' &&
        entry.deletedAt === undefined,
    )
    .sort(compareLatest);

  return found.find(({ status }) => status === 'done') ?? found.at(0);
};

/** What was done on a day and then deleted, if anything. */
export const selectUndone = (
  { entries }: Pick<StretchState, 'entries'>,
  day: string,
): Entry | undefined =>
  Object.values(entries)
    .filter(
      (entry) =>
        entry.day === day &&
        isMain(entry) &&
        entry.status === 'done' &&
        entry.deletedAt !== undefined,
    )
    .sort(compareLatest)
    .at(0);

/**
The challenge that was swapped away last on a day, while its swap can still be
undone: until something is written or picked about the one that came instead.
*/
export const selectLastSwap = (
  state: Pick<StretchState, 'drafts' | 'entries'>,
  today: string,
): Entry | undefined => {
  const current = selectToday(state, today);
  const last = Object.values(state.entries)
    .filter(
      (entry) =>
        entry.day === today && isMain(entry) && entry.status === 'swapped',
    )
    .sort(compareLatest)
    .at(0);

  return current?.status === 'active' &&
    !hasDraft(state, current.id) &&
    current.source === last?.source &&
    current.journeyId === last.journeyId
    ? last
    : undefined;
};

/** The challenge someone keeps for their next errand, while its week lasts. */
export const selectErrand = (
  { entries }: Pick<StretchState, 'entries'>,
  today: string,
): Entry | undefined =>
  Object.values(entries)
    .filter(
      (entry) =>
        entry.source === 'errand' &&
        entry.status === 'active' &&
        entry.deletedAt === undefined &&
        getLastDay(entry) >= today,
    )
    .sort(compareLatest)
    .at(0);

/** Every extra started today and not put back, in the order they were started. */
export const selectExtras = (state: StretchState, today: string): Entry[] =>
  getExtras(state.entries, today);

/**
What someone began to save and Today no longer shows, newest first: days before
today, and what another phone swapped or put back meanwhile.
*/
export const getOpenDrafts = (
  { drafts, entries }: Pick<StretchState, 'drafts' | 'entries'>,
  today: string,
): Entry[] => findOpenDrafts(entries, drafts, today);

/** Memories, newest first. */
export const selectDone = ({
  entries,
}: Pick<StretchState, 'entries'>): Entry[] => getDone(entries);

export const selectStreak = (state: StretchState, today: string): Streak =>
  getCurrentStreak(state.entries, today);

export const selectCategoryPoints = (
  state: StretchState,
): Record<Category, number> => getCategoryPoints(state.entries);

/** How long the last 7 days with something new felt, or nothing yet. */
export const selectMeter = (
  state: StretchState,
  today: string,
): number | undefined => getMeter(Object.values(state.entries), today);

/** How many of the last 7 days had something new. */
export const selectNewDays = (state: StretchState, today: string): number =>
  getNewDays(Object.values(state.entries), today);

/**
Whether the end of Oddquest+ that the store knows of was shown already. Each end
is shown once, so someone who comes back and leaves again hears of it again.
*/
export const selectLapseShown = ({
  access,
  offers,
}: Pick<StretchState, 'access' | 'offers'>): boolean =>
  offers.lapseShownFor !== undefined &&
  offers.lapseShownFor === access?.subscription.endsAt;

/** The week (its Monday) whose recap is waiting to be shown, if any. */
export const selectRecapDue = (
  { entries, recapWeek = '' }: StretchState,
  now: number,
): string | undefined => {
  const { day: today, hour } = getLocal(now);
  const start = getWeekStart(today);
  const isReady = today === addDays(start, SUNDAY) && hour >= RECAP_HOUR;
  const week = isReady ? start : addDays(start, -7);
  const days = Object.values(entries)
    .filter((entry) => isFinished(entry))
    .map(({ day }) => day);
  const isActive = days.some((day) => day >= week && day <= addDays(week, 6));
  // Someone who began on Friday or later has too little of a week to compare.
  const isWhole = days.some((day) => day <= addDays(week, LAST_START));

  // One shown while the clock was ahead says nothing about this week.
  const wasShown = week <= recapWeek && recapWeek <= start;

  return isActive && isWhole && !wasShown ? week : undefined;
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
