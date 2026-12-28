import { randomUUID } from 'expo-crypto';
import { getJourney } from '@/challenges/journeys';
import { getChallenge } from '@/challenges/library';
import { pickDaily } from '@/challenges/pick';
import { now } from '@/clock';
import { addDays, getDay } from '@/rules/days';
import { type Entry } from '@/types';
import { findEntry, getNextTime, hasDraft } from './entries';
import { getProgress } from './journey';
import { selectExtras, selectToday } from './selectors';
import { type Creator, type StartActions, type StretchState } from './types';

const SWAPS_FREE = 1;
const SWAPS_PLUS = 3;
const EXTRAS_PLUS = 3;

type Start = Pick<Entry, 'challengeId' | 'day' | 'journeyId' | 'source'>;

const makeEntry = (entry: Start): Entry => ({
  ...entry,
  id: randomUUID(),
  status: 'active',
  updatedAt: now(),
});

/**
The day's challenge. Two phones of one person pick it apart from each other, so
its id is the same on both, and it only counts as changed once they use it.
*/
const makeToday = ({ entries, seed }: StretchState, entry: Start): Entry => {
  const earlier = Object.values(entries).filter(
    ({ day, source }) =>
      day === entry.day && (source === 'daily' || source === 'journey'),
  ).length;

  return {
    ...entry,
    id: `${seed}-${entry.day}-${earlier + 1}`,
    status: 'active',
    updatedAt: 0,
  };
};

const pick = (
  { choices, entries, seed }: StretchState,
  today: string,
): string => {
  // The picker skips what was swapped today. Extras and the first challenge of
  // today must not come back either.
  const history = Object.values(entries).map((entry): Entry =>
    entry.day === today ? { ...entry, status: 'swapped' } : entry,
  );

  return pickDaily({ choices, entries: history, seed, today }).id;
};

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
        return entry;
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
        set({
          journey,
          profileUpdatedAt: getNextTime(state.profileUpdatedAt),
        });
      }

      return add(
        makeToday(state, {
          challengeId: next ?? pick(state, today),
          day: today,
          ...(next === undefined
            ? { source: 'daily' }
            : { journeyId: journey?.id, source: 'journey' }),
        }),
      );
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

      if (extras.length >= EXTRAS_PLUS) {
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

      if (
        !isPlus &&
        Object.values(state.entries).some(
          ({ source, status }) => source === 'journey' && status === 'done',
        )
      ) {
        return 'needsPlus';
      }

      const today = getDay(now());
      const entry = selectToday(state, today);
      const isWaiting = entry !== undefined && isInUse(entry);

      set((draft) => {
        draft.journey = {
          id,
          startedOn: isWaiting ? addDays(today, 1) : today,
        };
        draft.profileUpdatedAt = getNextTime(draft.profileUpdatedAt);

        const { challengeId } = getProgress(draft, isPlus);

        if (entry && !isWaiting) {
          Object.assign(draft.entries[entry.id], {
            challengeId,
            journeyId: id,
            source: 'journey',
            updatedAt: getNextTime(entry.updatedAt),
          });
        }
      });

      return 'done';
    },
    swap: (id, isPlus, { discardDraft = false } = {}) => {
      const old = findEntry(get(), id);

      if (
        old?.status !== 'active' ||
        (old.source !== 'daily' && old.source !== 'journey')
      ) {
        return 'missing';
      }

      const { day, journeyId, source } = old;
      const swaps = Object.values(get().entries).filter(
        (entry) => entry.day === day && entry.status === 'swapped',
      ).length;

      if (swaps >= SWAPS_PLUS) {
        return 'limit';
      }

      if (!isPlus && swaps >= SWAPS_FREE) {
        return 'needsPlus';
      }

      if (!discardDraft && hasDraft(get(), id)) {
        return 'hasDraft';
      }

      const fresh = makeToday(get(), {
        challengeId: pick(get(), day),
        day,
        source,
        ...(journeyId && { journeyId }),
      });

      set((state) => {
        Object.assign(state.entries[id], {
          status: 'swapped',
          updatedAt: getNextTime(old.updatedAt),
        });
        Reflect.deleteProperty(state.drafts, id);
        state.entries[fresh.id] = fresh;
      });

      return 'done';
    },
  };
};
