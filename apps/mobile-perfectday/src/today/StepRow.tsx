import { Touchable, useTheme, View } from '@shared/components';
import { useCallback, useState } from 'react';
import { describeStep } from '@/library/texts';
import { useDay } from '@/store/store';
import { radius } from '@/theme';
import { type Step } from '@/types';
import { Check } from '@/ui/Check';
import { tapSoftly } from '@/ui/haptics';
import { Line } from '@/ui/Line';
import { StepWhy } from '@/ui/StepWhy';
import { Words } from '@/ui/Words';

type Properties = {
  readonly isDone: boolean;
  /** The only step asked for today, after some days away. */
  readonly isOnly?: boolean;
  readonly onTick: (isDone: boolean) => void;
  readonly step: Step;
};

/** A step to tick. All of the row ticks it, and "Why" opens its reason. */
export const StepRow = ({
  isDone,
  isOnly = false,
  onTick,
  step,
}: Properties) => {
  const { colors } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const { name, time, why } = describeStep(step);

  const tick = useCallback(() => {
    tapSoftly();
    const { actions } = useDay.getState();

    if (isOnly) {
      actions.tickFirst(step.id);
    } else {
      actions.tick(step.id);
    }

    onTick(!isDone);
  }, [isDone, isOnly, onTick, step.id]);
  const toggle = useCallback(() => {
    setIsOpen((value) => !value);
  }, []);

  return (
    <View>
      <Line gap={8}>
        <Touchable
          accessibilityLabel={time === undefined ? name : `${name}, ${time}`}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isDone }}
          onPress={tick}
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            flexGrow: 1,
            flexShrink: 1,
            gap: 14,
            minHeight: 52,
          }}
        >
          <Check isDone={isDone} />
          <View flex={1}>
            <Words
              color={isDone ? 'mutedForeground' : 'foreground'}
              title={name}
              variant="label"
            />
            {time === undefined ? null : (
              <Words
                color="mutedForeground"
                title={time}
                variant="note"
              />
            )}
          </View>
        </Touchable>
        {why === undefined ? null : (
          <Touchable
            accessibilityLabel={`Why ${name}`}
            accessibilityRole="button"
            accessibilityState={{ expanded: isOpen }}
            onPress={toggle}
            style={{
              alignItems: 'center',
              borderColor: colors.input,
              borderRadius: radius.round,
              borderWidth: 1.5,
              justifyContent: 'center',
              minHeight: 48,
              minWidth: 60,
            }}
          >
            <Words
              title={isOpen ? 'Close' : 'Why'}
              variant="note"
            />
          </Touchable>
        )}
      </Line>
      {isOpen ? <StepWhy step={step} /> : null}
    </View>
  );
};
