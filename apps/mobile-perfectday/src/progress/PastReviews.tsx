import { View } from '@shared/components';
import { describeStep } from '@/library/texts';
import { useDay } from '@/store/store';
import { type Choice, type ReviewChoice, type Rows } from '@/types';
import { formatDay } from '@/ui/format';
import { Words } from '@/ui/Words';

const MOST = 8;

const sayChoice = (state: Rows, { choice, stepId }: ReviewChoice): string => {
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

/** What each weekly review changed, newest first. */
export const PastReviews = () => {
  const state = useDay();
  const weeks = Object.values(state.reviews)
    .filter(({ finishedAt }) => finishedAt !== undefined)
    .map(({ week }) => week)
    .sort((a, b) => a.localeCompare(b))
    .toReversed()
    .slice(0, MOST);

  return weeks.length === 0 ? null : (
    <View gap={8}>
      <Words
        title="Past reviews"
        variant="section"
      />
      {weeks.map((week) => {
        const change = Object.values(state.choices).find(
          (choice) => choice.week === week && choice.choice !== 'keep',
        );

        return (
          <View key={week}>
            <Words title={`Week of ${formatDay(week)}`} />
            <Words
              color="mutedForeground"
              title={change ? sayChoice(state, change) : 'Kept as it was'}
              variant="note"
            />
          </View>
        );
      })}
    </View>
  );
};
