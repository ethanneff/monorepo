import { Touchable, useTheme } from '@shared/components';
import { useCallback } from 'react';
import { radius } from '@/theme';
import { type Clock } from '@/types';
import { Words } from '@/ui/Words';

export type Part = { name: string; time: Clock };

/** One part of the day to pick. */
export const DayPartChoice = ({
  isPicked,
  onPick,
  part,
}: {
  readonly isPicked: boolean;
  readonly onPick: (time: Clock) => void;
  readonly part: Part;
}) => {
  const { colors } = useTheme();
  const pick = useCallback(() => {
    onPick(part.time);
  }, [onPick, part]);

  return (
    <Touchable
      accessibilityLabel={part.name}
      accessibilityRole="radio"
      accessibilityState={{ checked: isPicked }}
      onPress={pick}
      style={{
        alignItems: 'center',
        backgroundColor: isPicked ? colors.secondary : colors.card,
        borderColor: isPicked ? colors.foreground : colors.input,
        borderRadius: radius.round,
        borderWidth: isPicked ? 2.5 : 1.5,
        flexGrow: 1,
        justifyContent: 'center',
        minHeight: 48,
        paddingHorizontal: 12,
      }}
    >
      <Words
        strong={isPicked}
        title={part.name}
        variant="note"
      />
    </Touchable>
  );
};
