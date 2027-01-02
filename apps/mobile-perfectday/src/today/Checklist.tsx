import { View } from '@shared/components';
import { useCallback } from 'react';
import { getBlockDay, getSteps, getTickKey } from '@/rules/blocks';
import { useDay } from '@/store/store';
import { BigButton } from '@/ui/BigButton';
import { Focus } from './Focus';
import { StepRow } from './StepRow';

type Properties = {
  readonly blockId: string;
  readonly onTick: () => void;
  readonly today: string;
};

/** From this many steps on, one is shown at a time. */
const LONG = 6;

/** The steps of a block today. A longer block shows the next one with its why. */
export const Checklist = ({ blockId, onTick, today }: Properties) => {
  const state = useDay();
  const steps = getSteps(state, blockId).map((step) => {
    const key = getTickKey(today, step.id);

    return {
      isDone: Object.hasOwn(state.ticks, key) && state.ticks[key].isDone,
      step,
    };
  });
  const isLong = steps.length >= LONG;
  const next = isLong ? steps.find(({ isDone }) => !isDone) : undefined;
  const isStarted = getBlockDay(state, blockId, today)?.isStarted === true;
  const isOpen = steps.some(({ isDone }) => !isDone);

  const tickAll = useCallback(() => {
    useDay.getState().actions.tickAll(blockId);
    onTick();
  }, [blockId, onTick]);

  return (
    <View gap={2}>
      {steps.map(({ isDone, step }) =>
        next?.step.id === step.id ? (
          <Focus
            key={step.id}
            onTick={onTick}
            step={step}
          />
        ) : (
          <StepRow
            isDone={isDone}
            key={step.id}
            onTick={onTick}
            step={step}
          />
        ),
      )}
      {isOpen && (isLong || !isStarted) ? (
        <View paddingTop={8}>
          <BigButton
            label="I did all of them"
            onPress={tickAll}
            small
            tone="line"
          />
        </View>
      ) : null}
    </View>
  );
};
