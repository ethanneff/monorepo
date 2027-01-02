import { Touchable, useTheme, View } from '@shared/components';
import { useCallback } from 'react';
import { describeStep } from '@/library/texts';
import { useAppNavigation } from '@/navigation/routes';
import { useDay } from '@/store/store';
import { type Step } from '@/types';
import { BigButton } from '@/ui/BigButton';
import { Words } from '@/ui/Words';

/** A step in the list of a block that is being changed. */
export const StepLine = ({
  isFirst,
  isLast,
  step,
}: {
  readonly isFirst: boolean;
  readonly isLast: boolean;
  readonly step: Step;
}) => {
  const { colors } = useTheme();
  const navigation = useAppNavigation();
  const { name } = describeStep(step);
  const edit = useCallback(() => {
    navigation.navigate('EditStep', { blockId: step.blockId, stepId: step.id });
  }, [navigation, step]);
  const goUp = useCallback(() => {
    useDay.getState().actions.moveStep(step.id, -1);
  }, [step.id]);
  const goDown = useCallback(() => {
    useDay.getState().actions.moveStep(step.id, 1);
  }, [step.id]);

  return (
    <View
      alignItems="center"
      borderBottomWidth={1}
      borderColor={colors.border}
      flexDirection="row"
      flexWrap="wrap"
      gap={4}
    >
      <Touchable
        accessibilityLabel={`Change ${name}`}
        accessibilityRole="button"
        onPress={edit}
        style={{
          flexGrow: 1,
          flexShrink: 1,
          justifyContent: 'center',
          minHeight: 56,
        }}
      >
        <Words
          strong
          title={name}
        />
        {step.isCore ? (
          <Words
            color="mutedForeground"
            title="Needed to count"
            variant="note"
          />
        ) : null}
      </Touchable>
      <BigButton
        disabled={isFirst}
        hint={`Move ${name} up`}
        label="↑"
        onPress={goUp}
        small
        tone="quiet"
      />
      <BigButton
        disabled={isLast}
        hint={`Move ${name} down`}
        label="↓"
        onPress={goDown}
        small
        tone="quiet"
      />
    </View>
  );
};
