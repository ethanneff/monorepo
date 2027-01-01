import { useTheme, View } from '@shared/components';
import { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type Properties = {
  readonly color: string;
  /** From 0 to 1. */
  readonly share: number;
};

const HEIGHT = 12;

/** Stretches to its length once, when it appears. */
export const StretchBar = ({ color, share }: Properties) => {
  const { colors } = useTheme();
  const length = useSharedValue(0);

  useEffect(() => {
    length.set(
      withTiming(share, { duration: 400, easing: Easing.out(Easing.quad) }),
    );
  }, [length, share]);

  const style = useAnimatedStyle(() => ({ width: `${length.value * 100}%` }));

  return (
    <View
      backgroundColor={colors.muted}
      borderRadius={HEIGHT / 2}
      height={HEIGHT}
      overflow="hidden"
    >
      <Animated.View
        style={[
          {
            backgroundColor: color,
            borderRadius: HEIGHT / 2,
            height: HEIGHT,
            // The shortest answer is a dot, not nothing.
            minWidth: HEIGHT,
          },
          style,
        ]}
      />
    </View>
  );
};
