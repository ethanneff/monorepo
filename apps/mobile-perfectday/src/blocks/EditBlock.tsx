import { View } from '@shared/components';
import { useCallback, useEffect, useState } from 'react';
import { getLibraryBlock } from '@/library/blocks';
import { describeBlock } from '@/library/texts';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { ReminderBlocked } from '@/reminders/ReminderBlocked';
import { useReminder } from '@/reminders/useReminder';
import { getSteps } from '@/rules/blocks';
import { toClock } from '@/rules/day';
import { getUsualTime } from '@/rules/due';
import { getWeekdays } from '@/rules/pace';
import { useDay } from '@/store/store';
import { WHY_LENGTH } from '@/store/text';
import { type Clock } from '@/types';
import { BigButton } from '@/ui/BigButton';
import { confirm } from '@/ui/confirm';
import { Field } from '@/ui/Field';
import { Page } from '@/ui/Page';
import { TimeField } from '@/ui/TimeField';
import { Words } from '@/ui/Words';
import { DayPart } from './DayPart';
import { DaysField } from './DaysField';
import { resumeBlock } from './resumeBlock';
import { StepLine } from './StepLine';

/** Changes a block: its words, its time, and its steps. */
export const EditBlockScreen = ({ route }: ScreenProperties<'EditBlock'>) => {
  const { blockId } = route.params;
  const navigation = useAppNavigation();
  const state = useDay();
  const block = state.blocks[blockId];
  const before = describeBlock(block);
  const [name, setName] = useState(before.name);
  const [startsWhen, setStartsWhen] = useState(before.startsWhen ?? '');
  const [why, setWhy] = useState(block.why ?? '');
  const { change, isBlocked } = useReminder(blockId);
  const steps = getSteps(state, blockId);

  const isChanged =
    name !== before.name ||
    startsWhen !== (before.startsWhen ?? '') ||
    why !== (block.why ?? '');
  const save = useCallback(() => {
    if (!isChanged) {
      return;
    }

    const known = getLibraryBlock(blockId);

    useDay.getState().actions.editBlock(blockId, {
      name: name === known?.name ? undefined : name,
      remindAt: block.remindAt,
      startsWhen: startsWhen === known?.startsWhen ? undefined : startsWhen,
      why,
    });
  }, [block.remindAt, blockId, isChanged, name, startsWhen, why]);
  const leave = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  // Every way out keeps what was typed, as the time and the order already do.
  useEffect(
    () => navigation.addListener('beforeRemove', save),
    [navigation, save],
  );

  const pickDays = useCallback(
    (days: number[] | undefined) => {
      useDay.getState().actions.setDays(blockId, days);
    },
    [blockId],
  );
  const pickTime = useCallback(
    (time: Clock) => {
      useDay.getState().actions.setUsualTime(blockId, time);
    },
    [blockId],
  );
  const addStep = useCallback(() => {
    navigation.navigate('EditStep', { blockId });
  }, [blockId, navigation]);
  const pause = useCallback(() => {
    navigation.goBack();

    if (block.state === 'paused') {
      resumeBlock(blockId, () => {
        navigation.navigate('Plus');
      });
    } else {
      useDay.getState().actions.pauseBlock(blockId, true);
    }
  }, [block.state, blockId, navigation]);
  const remove = useCallback(() => {
    confirm({
      no: 'Keep it',
      text: 'The days you did it still count. Its texts are deleted.',
      title: `Remove ${name}?`,
      yes: {
        isDangerous: true,
        label: 'Remove',
        onPress: () => {
          navigation.popToTop();
          useDay.getState().actions.removeBlock(blockId);
        },
      },
    });
  }, [blockId, name, navigation]);

  return (
    <Page
      footer={
        <View gap={8}>
          <BigButton
            label="Done"
            onPress={leave}
          />
          <BigButton
            label={
              block.state === 'paused' ? 'Start it again' : 'Pause this block'
            }
            onPress={pause}
            small
            tone="line"
          />
          <BigButton
            label="Remove this block"
            onPress={remove}
            small
            tone="danger"
          />
        </View>
      }
      header={
        <Words
          title="Change this block"
          variant="hero"
        />
      }
    >
      <Field
        label="Name"
        onChange={setName}
        start={name}
      />
      <Field
        label="It starts when"
        onChange={setStartsWhen}
        start={startsWhen}
      />
      <Field
        hint="What it is good for"
        label="Your why"
        length={WHY_LENGTH}
        onChange={setWhy}
        start={why}
      />
      <DaysField
        onChange={pickDays}
        value={getWeekdays(block)}
      />
      {block.remindAt ? null : (
        <DayPart
          onPick={pickTime}
          time={toClock(block.position)}
        />
      )}
      <TimeField
        onChange={change}
        start={getUsualTime(blockId)}
        time={block.remindAt}
      />
      {isBlocked ? <ReminderBlocked /> : null}
      <View>
        <Words
          title="Steps"
          variant="section"
        />
        {steps.map((step, index) => (
          <StepLine
            isFirst={index === 0}
            isLast={index === steps.length - 1}
            key={step.id}
            step={step}
          />
        ))}
      </View>
      <BigButton
        label="Add my own step"
        onPress={addStep}
        small
        tone="line"
      />
    </Page>
  );
};
