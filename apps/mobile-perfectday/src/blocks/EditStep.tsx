import { Toggle, View } from '@shared/components';
import { useCallback, useState } from 'react';
import { describeStep } from '@/library/texts';
import { type ScreenProperties, useAppNavigation } from '@/navigation/routes';
import { getSteps } from '@/rules/blocks';
import { useDay } from '@/store/store';
import { WHY_LENGTH } from '@/store/text';
import { BigButton } from '@/ui/BigButton';
import { tell } from '@/ui/confirm';
import { Field } from '@/ui/Field';
import { Page } from '@/ui/Page';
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

  const save = useCallback(() => {
    const { actions } = useDay.getState();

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

    navigation.goBack();
  }, [before, blockId, isCore, name, navigation, step, stepId, why]);
  const remove = useCallback(() => {
    if (stepId === undefined) {
      return;
    }

    useDay.getState().actions.removeStep(stepId);
    navigation.goBack();
  }, [navigation, stepId]);
  const toggle = useCallback(() => {
    setIsCore((value) => !value);
  }, []);

  return (
    <Page
      footer={
        <View gap={8}>
          <BigButton
            disabled={name.trim() === ''}
            label={step ? 'Save' : 'Add this step'}
            onPress={save}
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
      isPushed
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
        <View
          alignItems="center"
          flexDirection="row"
          gap={12}
        >
          <View flex={1}>
            <Words
              strong
              title="The block needs it to count"
            />
            <Words
              color="mutedForeground"
              title="Keep this to the one to three steps that matter most."
              variant="note"
            />
          </View>
          <Toggle
            accessibilityLabel="The block needs it to count"
            checked={isCore}
            onPress={toggle}
            size={24}
          />
        </View>
      ) : null}
    </Page>
  );
};
