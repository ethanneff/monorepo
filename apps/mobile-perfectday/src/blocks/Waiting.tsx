import { View } from '@shared/components';
import { useCallback } from 'react';
import { describeStep } from '@/library/texts';
import { useDay } from '@/store/store';
import { type Step } from '@/types';
import { BigButton } from '@/ui/BigButton';
import { Line } from '@/ui/Line';
import { Words } from '@/ui/Words';

/** A step that joins later, or right away for someone who does it already. */
export const Waiting = ({ step }: { readonly step: Step }) => {
  const { name, why } = describeStep(step);
  const start = useCallback(() => {
    useDay.getState().actions.startStep(step.id);
  }, [step.id]);

  return (
    <Line>
      <View
        flexGrow={1}
        flexShrink={1}
      >
        <Words
          strong
          title={name}
        />
        {why === undefined ? null : (
          <Words
            color="mutedForeground"
            title={why}
            variant="note"
          />
        )}
      </View>
      <BigButton
        hint={`I already do this: ${name}`}
        label="I do this"
        onPress={start}
        small
        tone="line"
      />
    </Line>
  );
};
