import { randomUUID } from 'expo-crypto';
import { getJourney } from '@/challenges/journeys';
import { getChallenge } from '@/challenges/library';
import { now } from '@/clock';
import { addDays, getDay } from '@/rules/days';
import { EXTRAS_A_DAY } from '@/rules/limits';
import { type Entry } from '@/types';
import { findDraft, findEntry, getNextTime, hasDraft } from './entries';
import { getDaysDone, getProgress, hasFreeDay } from './journey';
import { makeToday, pickToday, type Start } from './pickToday';
import {
  selectErrand,
  selectExtras,
  selectToday,
  selectUndone,
} from './selectors';
import { changeSettings } from './settings';
import { type Creator, type StartActions, type StretchState } from './types';

const makeEntry = (entry: Start): Entry => ({
  ...entry,
  id: randomUUID(),
  status: 'active',
  updatedAt: now(),
});

/** Puts a journey's day in the place of an open challenge. */
const goOn = (state: StretchState, { id, updatedAt }: Entry, next?: string) => {
  Object.assign(state.entries[id], {
    challengeId: next,
    easier: undefined,
    journeyId: state.journey?.id,
    source: 'journey',
    updatedAt: getNextTime(updatedAt),
  });
};

/** Whether a journey's day was saved for the day before while it was open here too. */
const isRepeated = (state: StretchState, entry: Entry): boolean =>
  entry.source === 'journey' &&
  entry.journeyId !== undefined &&
  entry.journeyId === state.journey?.id &&
  getDaysDone(entry.journeyId, state).some(
    ({ challengeId, day }) =>
      challengeId === entry.challengeId && day === addDays(entry.day, -1),
  );

/** The day of a journey that should be here instead, after it waited or moved on. */
const getWaited = (
  state: StretchState,
  entry: Entry,
  isPlus: boolean,
): string | undefined =>
  (entry.source === 'daily' || isRepeated(state, entry)) &&
  entry.status === 'active' &&
  findDraft(state, entry.id) === undefined &&
  state.journey &&
  state.journey.startedOn <= entry.day
    ? getProgress(state, isPlus).challengeId
    : undefined;

export const createStartActions: Creator<StartActions> = (set, get) => {
  const add = (entry: Entry): Entry => {
    set((state) => {
      state.entries[entry.id] = entry;
    });

    return entry;
  };

  const isInUse = ({ id, status }: Entry): boolean =>
    status === 'done' || hasDraft(get(), id);

  return {
    openToday: (isPlus) => {
      const state = get();
      const today = getDay(now());
      const entry = selectToday(state, today);

      if (entry) {
        const waited = getWaited(state, entry, isPlus);

        if (waited === undefined) {
          return entry;
        }

        set((draft) => {
          goOn(draft, entry, waited);
        });

        return get().entries[entry.id];
      }

      const undone = selectUndone(state, today);

      // Deleting today's memory gives the day back, with the same challenge.
      if (undone) {
        const { challengeId, source } = undone;
        const journeyId = source === 'journey' ? state.journey?.id : undefined;

        return add(
          makeToday(state, {
            challengeId,
            day: today,
            source,
            ...(journeyId !== undefined && { journeyId }),
          }),
        );
      }

      // A clock that was ahead can leave a start that would take too long.
      const journey =
        state.journey && state.journey.startedOn > addDays(today, 1)
          ? { ...state.journey, startedOn: today }
          : state.journey;
      const next =
        journey && today >= journey.startedOn
          ? getProgress({ ...state, journey }, isPlus).challengeId
          : undefined;

      if (journey !== state.journey) {
        set((draft) => {
          changeSettings(draft, { journey });
        });
      }

      return add(
        makeToday(state, {
          challengeId: next ?? pickToday(state, today),
          day: today,
          ...(next === undefined
            ? { source: 'daily' }
            : { journeyId: journey?.id, source: 'journey' }),
        }),
      );
    },
    putBack: (id, { discardDraft = false } = {}) => {
      const entry = findEntry(get(), id);

      if (
        !entry ||
        !(
          entry.source === 'extra' ||
          entry.source === 'errand' ||
          // Today's own is swapped. An earlier one can only be let go.
          entry.day < getDay(now())
        ) ||
        entry.status !== 'active' ||
        entry.deletedAt !== undefined
      ) {
        return 'missing';
      }

      if (!discardDraft && hasDraft(get(), id)) {
        return 'hasDraft';
      }

      get().actions.discardDraft(id);
      // Deleted, not swapped: a swap would use up one of today's own.
      set((state) => {
        state.entries[id] = {
          challengeId: entry.challengeId,
          day: entry.day,
          deletedAt: now(),
          id,
          source: entry.source,
          status: entry.status,
          updatedAt: getNextTime(entry.updatedAt),
        };
      });

      return 'done';
    },
    startExtra: (challengeId, isPlus) => {
      if (!isPlus) {
        return 'needsPlus';
      }

      if (!getChallenge(challengeId)) {
        return 'missing';
      }

      const day = getDay(now());
      const extras = selectExtras(get(), day);

      if (extras.some((extra) => extra.challengeId === challengeId)) {
        return 'done';
      }

      if (extras.length >= EXTRAS_A_DAY) {
        return 'limit';
      }

      add(makeEntry({ challengeId, day, source: 'extra' }));

      return 'done';
    },
    startFirst: (challengeId) => {
      const first = Object.values(get().entries).find(
        ({ source }) => source === 'first',
      );

      if (!first) {
        return add(
          makeEntry({ challengeId, day: getDay(now()), source: 'first' }),
        );
      }

      return first.challengeId === challengeId || isInUse(first)
        ? first
        : add({
            ...first,
            challengeId,
            easier: undefined,
            updatedAt: getNextTime(first.updatedAt),
          });
    },
    startJourney: (id, isPlus) => {
      if (!getJourney(id)) {
        return 'missing';
      }

      const state = get();

      if (
        state.journey?.id === id &&
        getProgress(state, isPlus).challengeId !== undefined
      ) {
        return 'done';
      }

      if (!isPlus && !hasFreeDay(id, state.entries)) {
        return 'needsPlus';
      }

      const today = getDay(now());
      const entry = selectToday(state, today);
      // After it was stopped, its open day is still here.
      const isOwn = entry?.status === 'active' && entry.journeyId === id;
      const isWaiting = entry !== undefined && !isOwn && isInUse(entry);

      set((draft) => {
        changeSettings(draft, {
          journey: { id, startedOn: isWaiting ? addDays(today, 1) : today },
        });

        if (entry && !isOwn && !isWaiting) {
          goOn(draft, entry, getProgress(draft, isPlus).challengeId);
        }
      });

      return 'done';
    },
    stopJourney: () => {
      set((draft) => {
        changeSettings(draft, { journey: undefined });
      });
    },
    takeErrand: (challengeId) => {
      const day = getDay(now());
      const id = `${get().seed}-errand-${day}`;

      if (
        !getChallenge(challengeId) ||
        findEntry(get(), id) ||
        selectErrand(get(), day)
      ) {
        return;
      }

      // Two phones of one person take the same one.
      add({ ...makeEntry({ challengeId, day, source: 'errand' }), id });
    },
  };
};
