import { useReducedMotion, View } from '@shared/components';
import { borderRadius, spacing } from '@shared/utils';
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
import { NewDay } from './NewDay';

const CAPTION = 'A week with one new thing in it';
const MEMORY = 'Drew our front door from memory';
const NEW_DAY = 4;
// Together 400 ms, so the example can be read almost at once.
const PAUSE_MS = 80;
const OPEN_MS = 220;
const WORDS_MS = 100;
const WIDE = 6;

const days = Array.from({ length: 7 }, (_, index) => index);

/** A week of days that look alike, until the one with something new opens up. */
export const WideDay = () => {
  const isReduced = useReducedMotion();
  const width = useSharedValue(isReduced ? WIDE : 1);
  const memory = useSharedValue(isReduced ? 1 : 0);

  useEffect(() => {
    const easing = Easing.out(Easing.quad);

    width.set(
      isReduced
        ? WIDE
        : withDelay(PAUSE_MS, withTiming(WIDE, { duration: OPEN_MS, easing })),
    );
    memory.set(
      isReduced
        ? 1
        : withDelay(PAUSE_MS + OPEN_MS, withTiming(1, { duration: WORDS_MS })),
    );
  }, [isReduced, memory, width]);

  const newDayStyle = useAnimatedStyle(() => ({ flexGrow: width.value }));
  const memoryStyle = useAnimatedStyle(() => ({ opacity: memory.value }));

  return (
    <GradientCard
      accessibilityLabel={`${CAPTION}: ${MEMORY}`}
      fills
    >
      <View
        flexGrow={1}
        minHeight={160}
      >
        {/* The week once it is open. It gives the card its height from the start,
        so nothing moves when the day opens. */}
        <View
          flexDirection="row"
          flexGrow={1}
          gap={spacing.$8}
          opacity={0}
        >
          {days.map((day) => (
            <View
              flexBasis={0}
              flexGrow={day === NEW_DAY ? WIDE : 1}
              key={day}
            >
              {day === NEW_DAY ? <NewDay memory={MEMORY} /> : null}
            </View>
          ))}
        </View>
        <View
          bottom={0}
          flexDirection="row"
          gap={spacing.$8}
          left={0}
          position="absolute"
          right={0}
          top={0}
        >
          {days.map((day) => (
            <Animated.View
              key={day}
              style={[
                {
                  backgroundColor: `${gradientForeground}${day === NEW_DAY ? '' : '59'}`,
                  borderRadius: borderRadius.$12,
                  flexBasis: 0,
                  flexGrow: 1,
                  overflow: 'hidden',
                },
                day === NEW_DAY && newDayStyle,
              ]}
            >
              {day === NEW_DAY ? (
                <Animated.View style={[{ flex: 1 }, memoryStyle]}>
                  <NewDay memory={MEMORY} />
                </Animated.View>
              ) : null}
            </Animated.View>
          ))}
        </View>
      </View>
      <Words
        isOnGradient
        title={CAPTION}
      />
    </GradientCard>
  );
};
