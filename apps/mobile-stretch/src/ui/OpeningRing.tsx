import { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { gradientForeground } from '@/theme';

type Properties = {
  readonly delay: number;
  /** How wide it is before it opens. */
  readonly from: number;
};

const SIZE = 720;

export const OpeningRing = ({ delay, from }: Properties) => {
  const progress = useSharedValue(0);
  const start = from / SIZE;

  useEffect(() => {
    progress.set(
      withDelay(
        delay,
        withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) }),
      ),
    );
  }, [delay, progress]);

  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [{ scale: start + (1 - start) * progress.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          borderColor: gradientForeground,
          borderRadius: SIZE / 2,
          borderWidth: 20,
          height: SIZE,
          position: 'absolute',
          width: SIZE,
        },
        style,
      ]}
    />
  );
};
