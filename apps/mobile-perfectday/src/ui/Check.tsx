import { useTheme } from '@shared/components';
import { Circle, Path, Svg } from 'react-native-svg';

type Properties = { readonly isDone: boolean; readonly size?: number };

/** The round box in front of a step. Its row says whether it is ticked. */
export const Check = ({ isDone, size = 30 }: Properties) => {
  const { colors } = useTheme();

  return (
    <Svg
      height={size}
      viewBox="0 0 30 30"
      width={size}
    >
      <Circle
        cx={15}
        cy={15}
        fill={isDone ? colors.accent : colors.card}
        r={13.5}
        stroke={isDone ? colors.accent : colors.input}
        strokeWidth={2}
      />
      {isDone ? (
        <Path
          d="M9 15.5l4.2 4.2L21.5 11"
          fill="none"
          stroke={colors.card}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={3}
        />
      ) : null}
    </Svg>
  );
};
