import { View } from '@shared/components';
import { addDays } from '@shared/time';
import { useCallback } from 'react';
import { describeBlock } from '@/library/texts';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { getAppDay } from '@/rules/day';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { formatDay, formatWeekday } from '@/ui/format';
import { Page } from '@/ui/Page';
import { useNow } from '@/ui/useNow';
import { Words } from '@/ui/Words';
import { listPast } from './listPast';
import { PastStep } from './PastStep';

/** A day that is over. Yesterday can still be completed. */
export const PastDayScreen = ({ route }: ScreenProperties<'PastDay'>) => {
  const { day } = route.params;
  const state = useDay();
  const navigation = useAppNavigation();
  const today = getAppDay(useNow());
  const isYesterday = day === addDays(today, -1);
  const past = listPast(state, day, isYesterday);
  const leave = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  return (
    <Page
      footer={
        <BigButton
          label="Done"
          onPress={leave}
          tone={isYesterday ? 'yellow' : 'line'}
        />
      }
      header={
        <View gap={4}>
          <Words
            title={isYesterday ? 'Yesterday' : formatDay(day)}
            variant="hero"
          />
          <Words
            title={
              isYesterday
                ? 'Did something and forgot to tick it? Tick it now.'
                : formatWeekday(day)
            }
          />
        </View>
      }
    >
      {past.length === 0 ? (
        <Words title="Nothing was ticked that day." />
      ) : null}
      {past.map(({ block, steps }) => (
        <View key={block.id}>
          <Words
            title={describeBlock(block).name}
            variant="section"
          />
          {steps.map(({ isDone, step }) => (
            <PastStep
              canChange={isYesterday}
              day={day}
              isDone={isDone}
              key={step.id}
              step={step}
            />
          ))}
        </View>
      ))}
      {isYesterday ? null : (
        <Words
          color="mutedForeground"
          title="Only yesterday can still be changed. That keeps your numbers honest."
          variant="note"
        />
      )}
    </Page>
  );
};
