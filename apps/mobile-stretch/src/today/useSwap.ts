import { useCallback, useState } from 'react';
import { track } from '@/analytics';
import { getChallenge } from '@/challenges/library';
import { isUnsuited } from '@/store/entries';
import { selectLastSwap, selectToday } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { confirm } from '@/ui/confirm';
import { getSwapsLeft } from './getSwapsLeft';

type Input = {
  day: string;
  entry?: Entry;
  isPlus: boolean;
  /** Hears which challenge shows now. */
  onSwapped: (id: string) => void;
};

/** Swaps today's challenge, and takes a swap back until the next answer. */
export const useSwap = ({ day, entry, isPlus, onSwapped }: Input) => {
  const choices = useStretch((state) => state.choices);
  const entries = useStretch((state) => state.entries);
  const lastSwap = useStretch((state) => selectLastSwap(state, day));
  const [swappedId, setSwappedId] = useState<string>();
  const id = entry?.id;
  const challenge = entry && getChallenge(entry.challengeId);

  const show = useCallback(
    (shownId: string) => {
      setSwappedId(shownId);
      onSwapped(shownId);
    },
    [onSwapped],
  );

  const handleSwap = useCallback(async () => {
    if (!id || !challenge) {
      return;
    }

    const swap = (discardDraft: boolean) =>
      useStretch.getState().actions.swap(id, isPlus, { discardDraft });
    let result = swap(false);

    if (result === 'hasDraft') {
      const isSure = await confirm({
        action: 'Swap and delete it',
        detail: 'You started saving this day. Swapping deletes what you added.',
        isDestructive: true,
        keep: 'Keep this one',
        title: 'Swap this challenge?',
      });

      if (!isSure) {
        return;
      }

      result = swap(true);
    }

    const fresh = selectToday(useStretch.getState(), day);

    if (!(result === 'done' && fresh)) {
      return;
    }

    track('challenge_swapped', {
      category: challenge.category,
      challenge_id: challenge.id,
    });
    show(fresh.id);
  }, [challenge, day, id, isPlus, show]);

  const handleUndo = useCallback(() => {
    if (
      lastSwap &&
      useStretch.getState().actions.undoSwap(lastSwap.id) === 'done'
    ) {
      show(lastSwap.id);
    }
  }, [lastSwap, show]);

  return {
    handleSwap,
    /** Left out while there is no swap to take back. */
    handleUndo: lastSwap && handleUndo,
    left: getSwapsLeft(Object.values(entries), day, {
      isPlus,
      isUnsuited: entry !== undefined && isUnsuited(entry, choices),
    }),
    swappedId,
  };
};
