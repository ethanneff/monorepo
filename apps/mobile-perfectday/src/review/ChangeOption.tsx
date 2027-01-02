import { useCallback } from 'react';
import { describeStep } from '@/library/texts';
import { getEarlier } from '@/rules/due';
import { type BlockReview } from '@/rules/review';
import { formatClock } from '@/ui/format';
import { Option } from '@/ui/Option';

type Change = BlockReview['changes'][number];

const describe = (
  { choice, step }: Change,
  { block, steps }: BlockReview,
): { detail: string; title: string } => {
  const name = step ? describeStep(step).name : '';
  const time = formatClock(getEarlier(block));
  const core = steps.filter((line) => line.step.isCore).length;

  const texts: Record<Change['choice'], { detail: string; title: string }> = {
    add_step: {
      detail:
        (step && describeStep(step).why) ?? 'The next step for this block.',
      title: `Add “${name}”`,
    },
    change_start: block.remindAt
      ? {
          detail: `The same steps at ${time}, before you’re tired or busy`,
          title: 'Start 30 minutes earlier',
        }
      : {
          detail: 'One a day, and none once the block is done',
          title: `Get a reminder at ${time}`,
        },
    core_only: {
      detail: 'The others can join again, one at a time',
      title: core === 1 ? 'Only the main step' : `Only the ${core} main steps`,
    },
    keep: { detail: '', title: 'Keep it as it is' },
    move_step_first: {
      detail: 'The step you drop comes first',
      title: `Start with “${name}”`,
    },
    remove_step: {
      detail: 'A shorter block that you finish',
      title: `Take out “${name}”`,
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
