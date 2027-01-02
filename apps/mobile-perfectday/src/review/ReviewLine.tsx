import { useCallback } from 'react';
import { describeBlock, describeStep } from '@/library/texts';
import { useAppNavigation } from '@/navigation/routes';
import { type BlockReview } from '@/rules/review';
import { count } from '@/ui/format';
import { Panel } from '@/ui/Panel';

const sayDetail = ({ changes, days, done, stop }: BlockReview): string => {
  const [first] = changes;

  if (first.choice === 'add_step' && first.step) {
    return `Ready for one more step: ${describeStep(first.step).name}`;
  }

  return stop
    ? `You often stop before "${describeStep(stop).name}"`
    : `Done on ${done} of ${count(days, 'day')}`;
};

/** A block that could work better, or that is ready for more. */
export const ReviewLine = ({
  review,
  week,
}: {
  readonly review: BlockReview;
  readonly week: string;
}) => {
  const navigation = useAppNavigation();
  const { id } = review.block;
  const open = useCallback(() => {
    navigation.navigate('ReviewBlock', { blockId: id, week });
  }, [id, navigation, week]);

  return (
    <Panel
      action={review.kind === 'look' ? 'Make one change' : 'Add it'}
      detail={sayDetail(review)}
      onPress={open}
      title={describeBlock(review.block).name}
      tone="chart3"
    />
  );
};
