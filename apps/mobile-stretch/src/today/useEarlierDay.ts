import { type Action } from '@/ui/TextAction';
import { useTextSize } from '@/ui/useTextSize';
import { type LeftOpen } from './getLeftOpen';
import { useFinishLeftOpen } from './useFinishLeftOpen';
import { useLeftOpen } from './useLeftOpen';

type EarlierDay = {
  /** What the card under today's challenge shows. */
  card?: LeftOpen;
  doneTitle: string;
  /** The way to keep a run, right under the line about it. */
  finish?: Action;
  hasLeftOpen: boolean;
  runPlace?: 'above' | 'below';
};

/** What an earlier day still asks for while today's challenge is open too. */
export const useEarlierDay = (time: number): EarlierDay => {
  const { isLarge } = useTextSize();
  const leftOpen = useLeftOpen(time);
  const handleFinish = useFinishLeftOpen(leftOpen?.entry.id);

  if (!leftOpen) {
    return { doneTitle: 'Done it', hasLeftOpen: false };
  }

  // Large words about yesterday would push today's challenge off the screen, and
  // yesterday's can be all there is above the button.
  if (isLarge) {
    return {
      card: leftOpen,
      doneTitle: 'I did today’s',
      hasLeftOpen: true,
      ...(leftOpen.runAtStake > 0 && { runPlace: 'below' }),
    };
  }

  const isAtStake = leftOpen.runAtStake > 0;
  // Today's card has the same words, and the line above has the way to finish.
  const isTold = isAtStake && leftOpen.isRepeat && !leftOpen.hasDraft;

  return {
    doneTitle: 'Done it',
    hasLeftOpen: true,
    ...(!isTold && { card: leftOpen }),
    ...(isAtStake && {
      finish: { onPress: handleFinish, title: 'Finish yesterday’s' },
      runPlace: 'above',
    }),
  };
};
