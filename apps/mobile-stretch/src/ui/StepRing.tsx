import { useReducedMotion, useTheme } from '@shared/components';
import { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type Properties = {
  /** From 0 in the middle to 1 at the edge. */
  readonly position: number;
  readonly size: number;
  readonly state: 'ahead' | 'done' | 'new';
};

export const StepRing = ({ position, size, state }: Properties) => {
  const { colors } = useTheme();
  const isReduced = useReducedMotion();
  const openness = useSharedValue(state === 'new' ? 0 : 1);
  const doneColor = [colors.chart1, colors.chart2, colors.chart3][
    Math.round(position * 2)
  ];

  useEffect(() => {
    openness.set(
      withTiming(1, { duration: 400, easing: Easing.out(Easing.quad) }),
    );
  }, [openness]);

  const style = useAnimatedStyle(() => ({
    opacity: openness.value,
    transform: [{ scale: isReduced ? 1 : 0.5 + openness.value / 2 }],
  }));

  return (
    <Animated.View
      style={[
        {
          borderColor: state === 'ahead' ? colors.border : doneColor,
          borderRadius: size / 2,
          borderWidth: 2.5,
          height: size,
          position: 'absolute',
          width: size,
        },
        style,
      ]}
    />
  );
};
