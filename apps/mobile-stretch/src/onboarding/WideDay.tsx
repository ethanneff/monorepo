import { useReducedMotion, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { gradientForeground } from '@/theme';
import { GradientCard } from '@/ui/GradientCard';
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
    <GradientCard
      accessibilityLabel={CAPTION}
      fills
      minHeight={200}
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
    </GradientCard>
  );
};
