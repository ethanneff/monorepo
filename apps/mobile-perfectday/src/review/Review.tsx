import { View } from '@shared/components';
import { now } from '@shared/time';
import { useCallback, useMemo } from 'react';
import { describeBlock } from '@/library/texts';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { getAppDay } from '@/rules/day';
import { getWeekReview } from '@/rules/review';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { count, formatDay } from '@/ui/format';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { ReviewLine } from './ReviewLine';

const sayTitle = (all: number, looks: number): string => {
  if (looks === 0) {
    return all === 1 ? 'Your block runs well' : 'All your blocks run well';
  }

  return all === 1
    ? 'Make it easier'
    : `${all - looks} of ${all} blocks run well`;
};

/** A look back on the week: what works, and the few blocks that need a change. */
export const ReviewScreen = ({ route }: ScreenProperties<'Review'>) => {
  const { week } = route.params;
  const state = useDay();
  const navigation = useAppNavigation();
  const reviews = useMemo(
    () => getWeekReview(state, week, getAppDay(now())),
    [state, week],
  );
  // One change a week is what people keep up, so the first one is the only one.
  const hasChanged = Object.values(state.choices).some(
    (choice) => choice.week === week && choice.choice !== 'keep',
  );
  const open = reviews.filter(
    ({ block, changes }) =>
      !hasChanged &&
      changes.length > 0 &&
      !Object.hasOwn(state.choices, `${week} ${block.id}`),
  );
  const looks = reviews.filter(({ kind }) => kind === 'look').length;
  const rest = reviews.filter((review) => !open.includes(review));

  const finish = useCallback(() => {
    useDay.getState().actions.finishReview(week);
    navigation.popToTop();
  }, [navigation, week]);

  return (
    <Page
      footer={
        <BigButton
          label={open.length === 0 ? 'Finish this week' : 'Leave it as it is'}
          onPress={finish}
          tone={open.length === 0 ? 'yellow' : 'line'}
        />
      }
      header={
        <View gap={4}>
          <Words
            title={sayTitle(reviews.length, looks)}
            variant="hero"
          />
          <Words title={`Week of ${formatDay(week)}`} />
        </View>
      }
    >
      {open.length > 1 ? (
        <Words title="Pick one change for this week. The others can wait." />
      ) : null}
      {open.map((review) => (
        <ReviewLine
          key={review.block.id}
          review={review}
          week={week}
        />
      ))}
      {rest.length === 0 ? null : (
        <View gap={6}>
          <Words
            title={open.length === 0 ? 'This week' : 'Keep as they are'}
            variant="section"
          />
          {rest.map(({ block, days, done }) => (
            <View
              flexDirection="row"
              gap={12}
              justifyContent="space-between"
              key={block.id}
            >
              <Words
                grow
                title={describeBlock(block).name}
              />
              <Words
                color="mutedForeground"
                title={`${done} of ${count(days, 'day')}`}
              />
            </View>
          ))}
        </View>
      )}
    </Page>
  );
};
