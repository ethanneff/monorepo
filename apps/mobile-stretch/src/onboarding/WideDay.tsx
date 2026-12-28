import { Gradient, useReducedMotion, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { gradientForeground, gradients } from '@/theme';
import { Words } from '@/ui/Words';

const CAPTION = 'Seven days, one with something new';
const NEW_DAY = 4;
const PAUSE_MS = 500;
const WIDE = 5;

const days = Array.from({ length: 7 }, (_, index) => index);

/** A week of days that look alike, until the one with something new opens up. */
export const WideDay = () => {
  const isReduced = useReducedMotion();
  const width = useSharedValue(isReduced ? WIDE : 1);

  useEffect(() => {
    width.set(
      isReduced
        ? WIDE
        : withDelay(
            PAUSE_MS,
            withTiming(WIDE, {
              duration: 400,
              easing: Easing.out(Easing.quad),
            }),
          ),
    );
  }, [isReduced, width]);

  const newDayStyle = useAnimatedStyle(() => ({ flexGrow: width.value }));

  return (
    <Gradient
      accessibilityLabel={CAPTION}
      accessible
      borderCurve="continuous"
      borderRadius={28}
      flexGrow={1}
      gap={spacing.$16}
      minHeight={200}
      padding={spacing.$24}
      stops={gradients.dusk}
    >
      <View
        flexDirection="row"
        flexGrow={1}
        gap={spacing.$8}
      >
        {days.map((day) => (
          <Animated.View
            key={day}
            style={[
              {
                backgroundColor: gradientForeground,
                borderRadius: 12,
                flexBasis: 0,
                flexGrow: 1,
                opacity: day === NEW_DAY ? 1 : 0.35,
              },
              day === NEW_DAY && newDayStyle,
            ]}
          />
        ))}
      </View>
      <Words
        isOnGradient
        title={CAPTION}
      />
    </Gradient>
  );
};
