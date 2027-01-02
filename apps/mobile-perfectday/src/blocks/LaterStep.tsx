import { View } from '@shared/components';
import { useCallback } from 'react';
import { type LibraryStep } from '@/library/blocks';
import { BigButton } from '@/ui/BigButton';
import { Line } from '@/ui/Line';
import { Words } from '@/ui/Words';

/** A step that joins later, unless someone does it already. */
export const LaterStep = ({
  isPicked,
  onPick,
  step,
}: {
  readonly isPicked: boolean;
  readonly onPick: (id: string) => void;
  readonly step: LibraryStep;
}) => {
  const pick = useCallback(() => {
    onPick(step.id);
  }, [onPick, step.id]);

  return (
    <Line>
      <View
        flexGrow={1}
        flexShrink={1}
      >
        <Words
          strong
          title={step.name}
        />
        <Words
          color="mutedForeground"
          title={step.why}
          variant="note"
        />
      </View>
      <BigButton
        hint={`${isPicked ? 'Added' : 'I already do this'}: ${step.name}`}
        label={isPicked ? 'Added' : 'I do this'}
        onPress={pick}
        small
        tone={isPicked ? 'navy' : 'line'}
      />
    </Line>
  );
};
