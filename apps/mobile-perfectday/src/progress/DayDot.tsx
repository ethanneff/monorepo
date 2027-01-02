import { useTheme, View } from '@shared/components';
import { type DayKind } from '@/rules/weeks';
import { Words } from '@/ui/Words';

type Properties = {
  readonly kind: DayKind;
  readonly number: number;
};

const SIZE = 36;

/** One day as a circle: filled when it was good, dashed when it was a spare one. */
export const DayDot = ({ kind, number }: Properties) => {
  const { colors } = useTheme();
  const isDone = kind === 'done';
  const hasEdge = kind === 'open' || kind === 'skipped';

  return (
    <View
      alignItems="center"
      backgroundColor={isDone ? colors.accent : undefined}
      borderColor={hasEdge ? colors.input : undefined}
      borderRadius={SIZE / 2}
      borderStyle={kind === 'skipped' ? 'dashed' : 'solid'}
      borderWidth={hasEdge ? 2 : 0}
      height={SIZE}
      justifyContent="center"
      width={SIZE}
    >
      <Words
        color={isDone ? 'accentForeground' : 'mutedForeground'}
        fits
        strong={isDone}
        title={String(number)}
        variant="note"
      />
    </View>
  );
};
