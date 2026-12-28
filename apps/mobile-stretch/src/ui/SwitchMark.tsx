import { useTheme, View } from '@shared/components';
import Animated, {
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';

const KNOB = 24;
const EDGE = 3;
const TRAVEL = 20;

/** How a switch looks. The row around it is what a person taps. */
export const SwitchMark = ({ isOn }: { readonly isOn: boolean }) => {
  const { colors } = useTheme();

  const knobStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: withTiming(isOn ? TRAVEL : 0, { duration: 200 }) },
    ],
  }));

  return (
    <View
      backgroundColor={isOn ? colors.primary : colors.mutedForeground}
      borderRadius={KNOB / 2 + EDGE}
      padding={EDGE}
      width={KNOB + TRAVEL + 2 * EDGE}
    >
      <Animated.View
        style={[
          {
            backgroundColor: isOn ? colors.primaryForeground : colors.card,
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
