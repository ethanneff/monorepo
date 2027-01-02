import { View } from '@shared/components';
import { useDay } from '@/store/store';
import { formatDay } from '@/ui/format';
import { Words } from '@/ui/Words';
import { sayChoice } from './sayChoice';

const MOST = 8;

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
