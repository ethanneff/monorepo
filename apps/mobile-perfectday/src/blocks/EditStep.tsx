import { View } from '@shared/components';
import { useCallback, useEffect, useState } from 'react';
import { describeStep } from '@/library/texts';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { getSteps } from '@/rules/blocks';
import { useDay } from '@/store/store';
import { WHY_LENGTH } from '@/store/text';
import { BigButton } from '@/ui/BigButton';
import { confirm, tell } from '@/ui/confirm';
import { Field } from '@/ui/Field';
import { Page } from '@/ui/Page';
import { Switch } from '@/ui/Switch';
import { Words } from '@/ui/Words';

/** Changes a step, or adds one of the person's own. */
export const EditStepScreen = ({ route }: ScreenProperties<'EditStep'>) => {
  const { blockId, stepId } = route.params;
  const navigation = useAppNavigation();
  const step = useDay((state) =>
    stepId === undefined ? undefined : state.steps[stepId],
  );
  const isOnly = useDay((state) => getSteps(state, blockId).length === 1);
  const before = step && describeStep(step);
  const [name, setName] = useState(before?.name ?? '');
  const [why, setWhy] = useState(step?.why ?? '');
  const [isCore, setIsCore] = useState(step?.isCore ?? false);

  const isNew = stepId === undefined;
  const isEmpty = isNew && name.trim() === '';
  const isChanged =
    name !== (before?.name ?? '') ||
    why !== (step?.why ?? '') ||
    isCore !== (step?.isCore ?? false);
  const keep = useCallback(() => {
    const { actions } = useDay.getState();

    if (!isChanged || name.trim() === '') {
      return;
    }

    if (stepId !== undefined) {
      actions.editStep(stepId, {
        isCore,
        name: name === before?.name ? step?.name : name,
        why,
      });
    } else if (actions.addOwnStep(blockId, { name, why }) === 'waits') {
      tell(
        'It joins next',
        'One new step a week keeps it light. This one waits for your next review.',
      );
    }
  }, [before, blockId, isChanged, isCore, name, step, stepId, why]);
  const leave = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  // Every way out keeps what was typed, as on the page before.
  useEffect(
    () => navigation.addListener('beforeRemove', keep),
    [keep, navigation],
  );

  const remove = useCallback(() => {
    if (stepId === undefined) {
      return;
    }

    confirm({
      no: 'Keep it',
      text: 'The days you did it still count.',
      title: `Take out “${name}”?`,
      yes: {
        isDangerous: true,
        label: 'Take it out',
        onPress: () => {
          useDay.getState().actions.removeStep(stepId);
          navigation.goBack();
        },
      },
    });
  }, [name, navigation, stepId]);
  const toggle = useCallback(() => {
    setIsCore((value) => !value);
  }, []);

  return (
    <Page
      footer={
        <View gap={8}>
          <BigButton
            disabled={isEmpty}
            label={isNew ? 'Add this step' : 'Done'}
            onPress={leave}
          />
          {step && !isOnly ? (
            <BigButton
              label="Take this step out"
              onPress={remove}
              small
              tone="danger"
            />
          ) : null}
        </View>
      }
      header={
        <Words
          title={step ? 'Change a step' : 'A new step'}
          variant="hero"
        />
      }
    >
      <Field
        label="What to do"
        onChange={setName}
        start={name}
      />
      <Field
        hint={before?.why ?? 'What it is good for'}
        label="Your why"
        length={WHY_LENGTH}
        onChange={setWhy}
        start={why}
      />
      {step ? (
        <Switch
          detail="Keep this to the one to three steps that matter most."
          isOn={isCore}
          label="The block needs it to count"
          onPress={toggle}
        />
      ) : null}
    </Page>
  );
};
