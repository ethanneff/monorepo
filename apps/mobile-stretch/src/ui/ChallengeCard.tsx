import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useEffect, useState } from 'react';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { gradientForeground } from '@/theme';
import { type Category } from '@/types';
import { describeMinutes } from '@/words';
import { categories } from './categories';
import { ClosedChallenge } from './ClosedChallenge';
import { CornerRings } from './CornerRings';
import { Glyph } from './Glyph';
import { GradientCard } from './GradientCard';
import { OpeningRings } from './OpeningRings';
import { closedRings } from './rings';
import { textSizes } from './textSizes';
import { useNewPart } from './useNewPart';
import { useTextSize } from './useTextSize';
import { Words } from './Words';

type Properties = {
  readonly category: Category;
  /** What the cover says before the reveal. */
  readonly closedTitle?: string;
  /** Grows into the room its parent has. */
  readonly fills?: boolean;
  /** For one that replaced another: the page and a screen reader go here. */
  readonly isNew?: boolean;
  /** Changing it to true reveals the challenge. */
  readonly isOpen?: boolean;
  readonly minutes: number;
  readonly text: string;
  /** Most people would go there specially, which takes more time. */
  readonly trip?: true;
};

const getSize = ({ length }: string) => {
  if (length <= 50) return 'challengeShort';

  return length <= 80 ? 'challengeMedium' : 'challenge';
};

export const ChallengeCard = ({
  category,
  closedTitle = 'Today’s challenge is ready',
  fills = false,
  isNew = false,
  isOpen = true,
  minutes,
  text,
  trip,
}: Properties) => {
  const { icon, title } = categories[category];
  const { fit, fontScale, isLarge } = useTextSize();
  const duration = describeMinutes({ minutes, trip });
  const { fontSize, lineHeight, most } = textSizes.section;
  const line = fit(fontSize, lineHeight, most).lineHeight * fontScale;
  // The cover never cuts its title, and its rings stay in the middle.
  const closedHeight =
    closedRings[0] + 2 * (2 * spacing.$24 + line * (isLarge ? 3 : 2));
  const [wasClosed, setWasClosed] = useState(!isOpen);
  const ref = useNewPart(isNew);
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
    <GradientCard
      colors={category}
      fills={fills}
      minHeight={closedHeight}
    >
      <Animated.View style={[{ flexGrow: 1 }, openStyle]}>
        <View
          accessibilityElementsHidden={!isOpen}
          accessibilityLabel={`${text} ${title}, ${duration}`}
          accessible
          flexGrow={1}
          gap={spacing.$16}
          importantForAccessibility={isOpen ? 'auto' : 'no-hide-descendants'}
          ref={ref}
        >
          {/* First, so a long challenge never pushes it off a small screen. */}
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
          <Words
            isOnGradient
            size={getSize(text)}
            title={text}
          />
          {fills ? <CornerRings /> : null}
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
    </GradientCard>
  );
};
