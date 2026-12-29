import { getChallenge } from '@/challenges/library';
import { isLight, isPossible } from '@/challenges/pickPool';
import { getLocal, now } from '@/clock';
import { getDay } from '@/rules/days';
import { getSwapLimit } from '@/rules/limits';
import { type Entry } from '@/types';
import { attempt } from './attempt';
import {
  findDraft,
  findEntry,
  getNextTime,
  hasDraft,
  isUnsuited,
} from './entries';
import { getOtherEnding } from './journey';
import { removePhoto } from './photos';
import { makeToday, pickToday } from './pickToday';
import { selectLastSwap, selectToday } from './selectors';
import { type Creator, type StretchState, type SwapActions } from './types';

/** Another open pick for the same day, which an undone swap leaves behind. */
const findSpare = ({ entries }: StretchState, old: Entry): Entry | undefined =>
  Object.values(entries)
    .filter(
      ({ day, id, journeyId, source, status }) =>
        day === old.day &&
        id !== old.id &&
        journeyId === old.journeyId &&
        source === old.source &&
        status === 'active',
    )
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .at(0);

const fits = (
  { choices }: Pick<StretchState, 'choices'>,
  challengeId: string,
): boolean => {
  const challenge = getChallenge(challengeId);

  return (
    challenge !== undefined &&
    challenge.comfort <= choices.comfort &&
    isPossible(
      challenge,
      choices,
      isLight(getLocal(now()).hour) ? ['daylight'] : [],
    )
  );
};

/** What comes instead of a challenge that is swapped away. */
const getOther = (state: StretchState, old: Entry): Entry => {
  const { day, journeyId, source } = old;
  const spare = findSpare(state, old);
  const pick = (): string =>
    getOtherEnding(state, old) ?? pickToday(state, day);

  if (!spare) {
    return makeToday(state, {
      challengeId: pick(),
      day,
      source,
      ...(journeyId && { journeyId }),
    });
  }

  return {
    ...spare,
    challengeId: fits(state, spare.challengeId) ? spare.challengeId : pick(),
    updatedAt: getNextTime(spare.updatedAt),
  };
};

export const createSwapActions: Creator<SwapActions> = (set, get) => ({
  swap: (id, isPlus, { discardDraft = false } = {}) => {
    const old = findEntry(get(), id);

    if (
      old?.status !== 'active' ||
      (old.source !== 'daily' && old.source !== 'journey')
    ) {
      return 'missing';
    }

    const swaps = Object.values(get().entries).filter(
      (entry) => entry.day === old.day && entry.status === 'swapped',
    ).length;

    if (swaps >= getSwapLimit(true)) {
      return 'limit';
    }

    if (swaps >= getSwapLimit(isPlus) && !isUnsuited(old, get().choices)) {
      return 'needsPlus';
    }

    if (!discardDraft && hasDraft(get(), id)) {
      return 'hasDraft';
    }

    const { photo } = findDraft(get(), id) ?? {};
    const fresh = getOther(get(), old);

    set((state) => {
      Object.assign(state.entries[id], {
        status: 'swapped',
        updatedAt: getNextTime(old.updatedAt),
      });
      Reflect.deleteProperty(state.drafts, id);
      state.entries[fresh.id] = fresh;
    });

    if (photo !== undefined) {
      // One that stays is swept when the app starts.
      attempt(() => {
        removePhoto(photo);
      });
    }

    return 'done';
  },
  undoSwap: (id) => {
    const state = get();
    const last = selectLastSwap(state, getDay(now()));

    if (last?.id !== id) {
      return 'missing';
    }

    const current = selectToday(state, last.day);

    set((draft) => {
      Object.assign(draft.entries[id], {
        status: 'active',
        updatedAt: getNextTime(
          Math.max(last.updatedAt, current?.updatedAt ?? 0),
        ),
      });
    });

    return 'done';
  },
});
