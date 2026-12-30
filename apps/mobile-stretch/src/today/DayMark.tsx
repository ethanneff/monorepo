import { useTheme, View } from '@shared/components';
import { type DimensionValue } from 'react-native';
import { type WeekDay } from './getWeek';

const DOT = 4;
const REST = 8;
const LINE = 8;
const OPEN = 12;

/** A day as long as it felt. One without is a dot, a rest day a small ring, and today is still open, as yesterday can be. */
export const DayMark = ({ length = 1, state }: Omit<WeekDay, 'day'>) => {
  type Mark = {
    color?: string;
    /** The color of a ring, for a day without a fill. */
    edge?: string;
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
    open: { edge: colors.primary, height: REST, width: REST },
    rest: { edge: colors.mutedForeground, height: REST, width: REST },
    today: { edge: colors.primary, height: OPEN, width: OPEN },
  };
  const { color, edge, height, width } = marks[state];

  return (
    <View
      alignItems="center"
      flex={1}
      height={16}
      justifyContent="center"
    >
      <View
        backgroundColor={color}
        borderColor={edge}
        borderRadius={height / 2}
        borderWidth={edge === undefined ? 0 : 2}
        height={height}
        width={width}
      />
    </View>
  );
};
