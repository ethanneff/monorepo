import { byPosition, getBlockDay, getSteps } from '@/rules/blocks';
import { isPlanned } from '@/rules/pace';
import { type Block, type Rows, type Step } from '@/types';

type Past = { block: Block; steps: { isDone: boolean; step: Step }[] };

/**
What there was to do on a day: the steps as they stood then. Blocks that were not
begun that day are listed with today's steps, as long as they can still be ticked.
*/
export const listPast = (
  state: Rows,
  day: string,
  canChange: boolean,
): Past[] =>
  Object.values(state.blocks)
    .sort(byPosition)
    .flatMap((block): Past[] => {
      const begun = getBlockDay(state, block.id, day);

      if (begun) {
        const steps = begun.ticks
          .map(({ isDone, stepId }) => ({ isDone, step: state.steps[stepId] }))
          .sort((a, b) => byPosition(a.step, b.step));

        return [{ block, steps }];
      }

      const isOpen =
        canChange &&
        (block.state === 'learned' || block.state === 'learning') &&
        block.startedOn <= day &&
        isPlanned(state, block, day);

      return isOpen
        ? [
            {
              block,
              steps: getSteps(state, block.id).map((step) => ({
                isDone: false,
                step,
              })),
            },
          ]
        : [];
    });
