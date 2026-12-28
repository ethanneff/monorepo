import { Gradient, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useEffect, useState } from 'react';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { gradientForeground, gradients } from '@/theme';
import { type Category } from '@/types';
import { categories } from './categories';
import { ClosedChallenge } from './ClosedChallenge';
import { Glyph } from './Glyph';
import { OpeningRings } from './OpeningRings';
import { useTextSize } from './useTextSize';
import { Words } from './Words';

type Properties = {
  readonly category: Category;
  /** What the cover says before the reveal. */
  readonly closedTitle?: string;
  /** Grows into the room its parent has. */
  readonly fills?: boolean;
  /** Changing it to true reveals the challenge. */
  readonly isOpen?: boolean;
  readonly minutes: number;
  readonly text: string;
};

const RADIUS = 28;

const getSize = ({ length }: string) => {
  if (length <= 50) return 'challengeShort';

  return length <= 80 ? 'challengeMedium' : 'challenge';
};

export const ChallengeCard = ({
  category,
  closedTitle = 'Today’s challenge is ready',
  fills = false,
  isOpen = true,
  minutes,
  text,
}: Properties) => {
  const { icon, title } = categories[category];
  const { isLarge } = useTextSize();
  const duration = minutes === 1 ? '1 minute' : `${minutes} minutes`;
  const [wasClosed, setWasClosed] = useState(!isOpen);
  const openness = useSharedValue(isOpen ? 1 : 0);

  if (!isOpen && !wasClosed) setWasClosed(true);

  useEffect(() => {
    openness.set(withTiming(isOpen ? 1 : 0, { duration: 400 }));
  }, [isOpen, openness]);

  const openStyle = useAnimatedStyle(() => ({
    opacity: interpolate(openness.value, [0.4, 1], [0, 1], 'clamp'),
  }));
  const closedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(openness.value, [0, 0.6], [1, 0], 'clamp'),
  }));

  return (
    <Gradient
      borderCurve="continuous"
      borderRadius={RADIUS}
      flexGrow={fills ? 1 : 0}
      minHeight={isLarge ? 480 : 280}
      overflow="hidden"
      stops={gradients[category]}
    >
      <Animated.View style={[{ flexGrow: 1 }, openStyle]}>
        <View
          accessibilityElementsHidden={!isOpen}
          accessibilityLabel={`${text} ${title}, ${duration}`}
          accessible
          flexGrow={1}
          gap={spacing.$32}
          importantForAccessibility={isOpen ? 'auto' : 'no-hide-descendants'}
          justifyContent="space-between"
          padding={spacing.$24}
        >
          <Words
            isOnGradient
            size={getSize(text)}
            title={text}
          />
          <View
            alignItems="center"
            columnGap={spacing.$16}
            flexDirection="row"
            flexWrap="wrap"
            justifyContent="space-between"
            rowGap={spacing.$4}
          >
            <View
              alignItems="center"
              flexDirection="row"
              gap={spacing.$8}
            >
              <Glyph
                color={gradientForeground}
                name={icon}
                size={22}
              />
              <Words
                isOnGradient
                size="strong"
                title={title}
              />
            </View>
            <Words
              isOnGradient
              title={duration}
            />
          </View>
        </View>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
          closedStyle,
        ]}
      >
        <ClosedChallenge
          isHidden={isOpen}
          title={closedTitle}
        />
      </Animated.View>
      {isOpen && wasClosed ? <OpeningRings /> : null}
    </Gradient>
  );
};
