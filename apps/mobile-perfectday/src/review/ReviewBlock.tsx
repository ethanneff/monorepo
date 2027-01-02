import { View } from '@shared/components';
import { now } from '@shared/time';
import { useCallback, useMemo, useState } from 'react';
import { describeBlock, describeStep } from '@/library/texts';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { turnOnReminders } from '@/reminders/reminders';
import { getAppDay } from '@/rules/day';
import { type BlockReview, getWeekReview } from '@/rules/review';
import { useDay } from '@/store/store';
import { Bar } from '@/ui/Bar';
import { BigButton } from '@/ui/BigButton';
import { Page } from '@/ui/Page';
import { Words } from '@/ui/Words';
import { ChangeOption } from './ChangeOption';

const OFTEN = 4;

/** One block's week, step by step, and one change for the next. */
export const ReviewBlockScreen = ({
  route,
}: ScreenProperties<'ReviewBlock'>) => {
  type Change = BlockReview['changes'][number];
  const { blockId, week } = route.params;
  const navigation = useAppNavigation();
  // What was offered stays while the choice is being carried out.
  const review = useMemo(
    () =>
      getWeekReview(useDay.getState(), week, getAppDay(now())).find(
        ({ block }) => block.id === blockId,
      ),
    [blockId, week],
  );
  const [picked, setPicked] = useState(0);
  const why = useDay((state) => state.blocks[blockId].why);

  const choose = useCallback(
    (change: Change) => {
      useDay.getState().actions.choose(week, {
        blockId,
        choice: change.choice,
        stepId: change.step?.id,
      });

      if (change.choice === 'change_start') {
        void turnOnReminders();
      }

      navigation.goBack();
    },
    [blockId, navigation, week],
  );
  const apply = useCallback(() => {
    if (review) {
      choose(review.changes[picked]);
    }
  }, [choose, picked, review]);
  const keep = useCallback(() => {
    choose({ choice: 'keep' });
  }, [choose]);
  const editWhy = useCallback(() => {
    navigation.navigate('EditBlock', { blockId });
  }, [blockId, navigation]);

  if (!review || review.changes.length === 0) {
    return null;
  }

  const { block, changes, days, stop } = review;
  const isAddition = changes[0].choice === 'add_step';
  const title = stop
    ? `You often stop before “${describeStep(stop).name}”`
    : 'How it went';

  return (
    <Page
      footer={
        <View gap={4}>
          <BigButton
            label={isAddition ? 'Add this step' : 'Use this change'}
            onPress={apply}
          />
          <BigButton
            label={isAddition ? 'Not this week' : 'Keep it as it is'}
            onPress={keep}
            small
            tone="quiet"
          />
        </View>
      }
      header={
        <View gap={6}>
          <Words
            title={describeBlock(block).name}
            variant="hero"
          />
          {why === undefined ? null : (
            <View gap={6}>
              <Words title={`Your why: ${why}. Still true?`} />
              <BigButton
                label="Change my why"
                onPress={editWhy}
                small
                tone="line"
              />
            </View>
          )}
        </View>
      }
    >
      <Words
        title={title}
        variant="section"
      />
      <View gap={10}>
        {review.steps.map(({ count, step }) => (
          <View
            gap={4}
            key={step.id}
          >
            <View
              flexDirection="row"
              gap={12}
              justifyContent="space-between"
            >
              <Words
                grow
                title={describeStep(step).name}
                variant="note"
              />
              <Words
                title={`${count} of ${days}`}
                variant="note"
              />
            </View>
            <Bar
              isLow={days - count >= OFTEN}
              share={count / days}
            />
          </View>
        ))}
      </View>
      <Words
        title={
          isAddition
            ? 'Ready for one more step?'
            : 'Pick one change for next week'
        }
        variant="section"
      />
      {changes.map((change, index) => (
        <ChangeOption
          change={change}
          index={index}
          isPicked={index === picked}
          key={change.choice}
          onPick={setPicked}
          review={review}
        />
      ))}
    </Page>
  );
};
