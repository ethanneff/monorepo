import { useCallback } from 'react';
import { getLibraryBlock } from '@/library/blocks';
import { describeStep } from '@/library/texts';
import { getMinutes, toClock } from '@/rules/day';
import { type BlockReview } from '@/rules/review';
import { formatClock } from '@/ui/format';
import { Option } from '@/ui/Option';

type Change = BlockReview['changes'][number];

const NOON = { hour: 12, minute: 0 };
const HALF_HOUR = 30;

const describe = (
  { choice, step }: Change,
  { block, steps }: BlockReview,
): { detail: string; title: string } => {
  const name = step ? describeStep(step).name : '';
  const time = block.remindAt ?? getLibraryBlock(block.id)?.remindAt ?? NOON;
  const earlier = toClock(Math.max(0, getMinutes(time) - HALF_HOUR));
  const core = steps.filter((line) => line.step.isCore).length;

  const texts: Record<Change['choice'], { detail: string; title: string }> = {
    add_step: {
      detail:
        (step && describeStep(step).why) ?? 'The next step for this block.',
      title: `Add "${name}"`,
    },
    change_start: {
      detail: `The same steps at ${formatClock(earlier)}, before you’re tired or busy`,
      title: 'Start 30 minutes earlier',
    },
    core_only: {
      detail: 'The others can join again, one at a time',
      title: core === 1 ? 'Only the main step' : `Only the ${core} main steps`,
    },
    keep: { detail: '', title: 'Keep it as it is' },
    move_step_first: {
      detail: 'The step you drop comes first',
      title: `Start with "${name}"`,
    },
    remove_step: {
      detail: 'A shorter block that you finish',
      title: `Take out "${name}"`,
    },
  };

  return texts[choice];
};

/** One change to pick in a review. */
export const ChangeOption = ({
  change,
  index,
  isPicked,
  onPick,
  review,
}: {
  readonly change: Change;
  readonly index: number;
  readonly isPicked: boolean;
  readonly onPick: (index: number) => void;
  readonly review: BlockReview;
}) => {
  const { detail, title } = describe(change, review);
  const pick = useCallback(() => {
    onPick(index);
  }, [index, onPick]);

  return (
    <Option
      detail={detail}
      isPicked={isPicked}
      onPress={pick}
      title={title}
    />
  );
};
