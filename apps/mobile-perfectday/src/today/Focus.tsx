import { useTheme, View } from '@shared/components';
import { useCallback } from 'react';
import { describeStep } from '@/library/texts';
import { useDay } from '@/store/store';
import { radius } from '@/theme';
import { type Step } from '@/types';
import { BigButton } from '@/ui/BigButton';
import { tapSoftly } from '@/ui/haptics';
import { StepWhy } from '@/ui/StepWhy';
import { Words } from '@/ui/Words';

type Properties = {
  readonly onTick: (isDone: boolean) => void;
  readonly step: Step;
};

/** The step to do now in a longer block, with its why. */
export const Focus = ({ onTick, step }: Properties) => {
  const { colors } = useTheme();
  const { name, time } = describeStep(step);
  const finish = useCallback(() => {
    tapSoftly();
    useDay.getState().actions.tick(step.id);
    onTick(true);
  }, [onTick, step.id]);

  return (
    <View
      borderColor={colors.foreground}
      borderRadius={radius.box}
      borderWidth={2.5}
      gap={10}
      marginVertical={6}
      padding={16}
    >
      <Words
        title={name}
        variant="section"
      />
      {time === undefined ? null : (
        <Words
          color="mutedForeground"
          title={time}
          variant="note"
        />
      )}
      <StepWhy step={step} />
      <BigButton
        hint={`Done: ${name}`}
        label="Done"
        onPress={finish}
      />
    </View>
  );
};
