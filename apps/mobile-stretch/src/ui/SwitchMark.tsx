import { useTheme, View } from '@shared/components';
import Animated, {
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';

const KNOB = 24;
const EDGE = 4;
const LINE = 2;
const TRAVEL = 20;

/** Full while it is on, and only an outline while it is off. The row is tapped. */
export const SwitchMark = ({ isOn }: { readonly isOn: boolean }) => {
  const { colors } = useTheme();

  const knobStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: withTiming(isOn ? TRAVEL : 0, { duration: 200 }) },
    ],
  }));

  return (
    <View
      backgroundColor={isOn ? colors.primary : colors.background}
      borderColor={isOn ? colors.primary : colors.input}
      borderRadius={KNOB / 2 + EDGE}
      borderWidth={LINE}
      padding={EDGE - LINE}
      width={KNOB + TRAVEL + 2 * EDGE}
    >
      <Animated.View
        style={[
          {
            backgroundColor: isOn ? colors.primaryForeground : colors.input,
            borderRadius: KNOB / 2,
            height: KNOB,
            width: KNOB,
          },
          knobStyle,
        ]}
      />
    </View>
  );
};
