import { Touchable, View } from '@shared/components';
import { useCallback } from 'react';
import { describeStep } from '@/library/texts';
import { useDay } from '@/store/store';
import { type Step } from '@/types';
import { Check } from '@/ui/Check';
import { tapSoftly } from '@/ui/haptics';
import { Words } from '@/ui/Words';

type Properties = {
  readonly canChange: boolean;
  readonly day: string;
  readonly isDone: boolean;
  readonly step: Step;
};

/** A step on a day that is over. Yesterday's can still be ticked. */
export const PastStep = ({ canChange, day, isDone, step }: Properties) => {
  const { name } = describeStep(step);
  const tick = useCallback(() => {
    tapSoftly();
    useDay.getState().actions.tickOn(day, step.id);
  }, [day, step.id]);

  return (
    <Touchable
      accessibilityLabel={name}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: isDone, disabled: !canChange }}
      disabled={!canChange}
      onPress={tick}
      style={{
        alignItems: 'center',
        flexDirection: 'row',
        gap: 14,
        minHeight: 48,
      }}
    >
      <Check isDone={isDone} />
      <View flex={1}>
        <Words
          title={name}
          variant="label"
        />
      </View>
    </Touchable>
  );
};
