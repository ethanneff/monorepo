import { describeStep } from '@/library/texts';
import { type Choice, type ReviewChoice, type Rows } from '@/types';

/** What someone changed in a review, in a few words. */
export const sayChoice = (
  state: Rows,
  { choice, stepId }: ReviewChoice,
): string => {
  const name =
    stepId !== undefined && Object.hasOwn(state.steps, stepId)
      ? `“${describeStep(state.steps[stepId]).name}”`
      : 'a step';
  const texts: Record<Choice, string> = {
    add_step: `Added ${name}`,
    change_start: 'Another start',
    core_only: 'Only the main steps',
    keep: 'Kept as it was',
    move_step_first: `${name} came first`,
    remove_step: `Took out ${name}`,
  };

  return texts[choice];
};
