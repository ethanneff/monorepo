import { useTheme, View } from '@shared/components';
import { type DimensionValue } from 'react-native';
import { type WeekDay } from './getWeek';

const DOT = 4;
const LINE = 8;
const OPEN = 12;

/** A day as long as it felt. A day without one is a dot, and today is still open. */
export const DayMark = ({ length = 1, state }: Omit<WeekDay, 'day'>) => {
  type Mark = {
    color?: string;
    hasEdge?: boolean;
    height: number;
    width: DimensionValue;
  };
  const { colors } = useTheme();

  const marks: Record<WeekDay['state'], Mark> = {
    ahead: { color: colors.input, height: DOT, width: DOT },
    before: { height: DOT, width: DOT },
    done: {
      color: colors.primary,
      height: LINE,
      width: `${length * 16 + 12}%`,
    },
    missed: { color: colors.mutedForeground, height: DOT, width: DOT },
    rest: { color: colors.mutedForeground, height: DOT, width: DOT },
    today: { hasEdge: true, height: OPEN, width: OPEN },
  };
  const { color, hasEdge = false, height, width } = marks[state];

  return (
    <View
      alignItems="center"
      flex={1}
      height={16}
      justifyContent="center"
    >
      <View
        backgroundColor={color}
        borderColor={colors.primary}
        borderRadius={height / 2}
        borderWidth={hasEdge ? 2 : 0}
        height={height}
        width={width}
      />
    </View>
  );
};
