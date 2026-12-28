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
import { gradientForeground, gradients } from '@/theme';
import { categories } from '@/ui/categories';
import { Glyph } from '@/ui/Glyph';
import { GradientCard } from '@/ui/GradientCard';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';

const CAPTION = 'A week with one new thing in it';
const MEMORY = 'Drew our front door from memory';
/** Stands on the white day in both themes. */
const [, INK] = gradients.creative;
const NEW_DAY = 4;
const OPEN_MS = 400;
const PAUSE_MS = 500;
const WIDE = 6;

const days = Array.from({ length: 7 }, (_, index) => index);

/** A week of days that look alike, until the one with something new opens up. */
export const WideDay = () => {
  const isReduced = useReducedMotion();
  const { isLarge } = useTextSize();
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
        : withDelay(PAUSE_MS + OPEN_MS, withTiming(1, { duration: 300 })),
    );
  }, [isReduced, memory, width]);

  const newDayStyle = useAnimatedStyle(() => ({ flexGrow: width.value }));
  const memoryStyle = useAnimatedStyle(() => ({ opacity: memory.value }));

  return (
    <GradientCard
      accessibilityLabel={`${CAPTION}: ${MEMORY}`}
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
                backgroundColor: `${gradientForeground}${day === NEW_DAY ? '' : '59'}`,
                borderRadius: 12,
                flexBasis: 0,
                flexGrow: 1,
                overflow: 'hidden',
              },
              day === NEW_DAY && newDayStyle,
            ]}
          >
            {day === NEW_DAY ? (
              <Animated.View
                style={[
                  {
                    alignItems: isLarge ? 'center' : 'flex-start',
                    flex: 1,
                    gap: spacing.$8,
                    justifyContent: 'space-between',
                    padding: spacing.$12,
                  },
                  memoryStyle,
                ]}
              >
                <Glyph
                  color={INK}
                  name={categories.creative.icon}
                  size={28}
                />
                {/* Large words would not fit in a day. */}
                {isLarge ? null : (
                  <Words
                    size="strong"
                    style={{ color: INK }}
                    title={MEMORY}
                  />
                )}
              </Animated.View>
            ) : null}
          </Animated.View>
        ))}
      </View>
      <Words
        isOnGradient
        title={CAPTION}
      />
    </GradientCard>
  );
};
