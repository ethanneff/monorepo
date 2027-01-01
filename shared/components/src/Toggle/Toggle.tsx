import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { getTapSize } from '../Theme/getTapSize';
import { useTheme } from '../Theme/useTheme';
import { Touchable } from '../Touchable/Touchable';
import { View } from '../View/View';

type Properties = {
  /** What the switch controls, such as "Dark mode". */
  readonly accessibilityLabel: string;
  readonly checked: boolean;
  readonly onPress: () => void;
  readonly size?: number;
};

export const Toggle = ({
  accessibilityLabel,
  checked,
  onPress,
  size = 16,
}: Properties) => {
  const { colors, spacing } = useTheme();
  const tapSize = getTapSize();
  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: withTiming(checked ? size : 0, { duration: 200 }) },
      ],
    };
  });

  return (
    <Touchable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="switch"
      accessibilityState={{ checked }}
      onPress={onPress}
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: tapSize,
        minWidth: tapSize,
      }}
      withoutFeedback
    >
      <View
        alignItems="center"
        backgroundColor={checked ? colors.foreground : colors.border}
        borderRadius={size}
        flexDirection="row"
        padding={spacing.$2}
      >
        <Animated.View
          entering={FadeIn}
          exiting={FadeOut}
          style={animatedStyle}
        >
          <View
            backgroundColor={colors.primaryForeground}
            borderRadius={size}
            height={size}
            width={size}
          />
        </Animated.View>
        <View
          borderRadius={size}
          height={size}
          opacity={0}
          width={size}
        />
      </View>
    </Touchable>
  );
};
