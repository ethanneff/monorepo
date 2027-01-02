import { View } from '@shared/components';
import { useCallback } from 'react';
import { describeBlock } from '@/library/texts';
import { useAppNavigation } from '@/navigation/routes';
import { useIsPlus } from '@/plus/access';
import { getAppDay } from '@/rules/day';
import { getPace } from '@/rules/pace';
import {
  canAdd,
  countLately,
  getNewestBlock,
  isBlockOffered,
} from '@/rules/ramp';
import { getReviewWeek } from '@/rules/review';
import { useDay } from '@/store/store';
import { count } from '@/ui/format';
import { Panel } from '@/ui/Panel';
import { SaveWarning } from './SaveWarning';

/** Said long before the price comes up, so it never feels like a trap. */
const SHARE = 'One block is free, more come with Plus.';

/** What else is there today: a week to look at, a new block, or how far it is. */
export const Notices = ({ now }: { readonly now: number }) => {
  const state = useDay();
  const navigation = useAppNavigation();
  const isPlus = useIsPlus();
  const today = getAppDay(now);
  const week = getReviewWeek(state, now);
  const newest = getNewestBlock(state);
  const isOffered = isBlockOffered(state, today);

  const review = useCallback(() => {
    if (week !== undefined) {
      navigation.navigate('Review', { week });
    }
  }, [navigation, week]);
  const choose = useCallback(() => {
    navigation.navigate('NextBlock');
  }, [navigation]);

  const hint = isPlus ? '' : ` ${SHARE}`;
  const left = newest
    ? getPace(newest).enough - countLately(state, newest.id, today)
    : 0;

  return (
    <View gap={10}>
      <SaveWarning />
      {week === undefined ? null : (
        <Panel
          action="Look at it"
          detail="About a minute. Keep what works, and change one thing."
          onPress={review}
          title="Your week is ready"
          tone="chart3"
        />
      )}
      {isOffered ? (
        <Panel
          action="Choose one"
          detail={isPlus ? 'It starts with its first few steps.' : SHARE}
          onPress={choose}
          title="Ready for one more block?"
          tone="chart3"
        />
      ) : null}
      {!isOffered &&
      newest?.state === 'learned' &&
      !canAdd(state.addedOn, today) ? (
        <Panel detail="One new thing a week. The next block can open on Monday." />
      ) : null}
      {!isOffered && newest?.state === 'learning' && left > 0 ? (
        <Panel
          detail={`${count(left, 'more good day')} with ${describeBlock(newest).name} ${left === 1 ? 'opens' : 'open'} the next block.${hint}`}
        />
      ) : null}
    </View>
  );
};
