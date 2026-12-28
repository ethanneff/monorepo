import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import Animated, {
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { getChallenge } from '@/challenges/library';
import { getVersion } from '@/challenges/version';
import { isEasier } from '@/store/entries';
import { useStretch } from '@/store/store';
import { type Entry } from '@/types';
import { ChallengeCard } from '@/ui/ChallengeCard';
import { TextAction } from '@/ui/TextAction';
import { Words } from '@/ui/Words';

type Properties = {
  /** What the closed card says. */
  readonly closedTitle?: string;
  /** Nothing while it is being chosen, which looks like a closed card. */
  readonly entry?: Entry;
  readonly isOpen?: boolean;
};

/** A challenge, why it is worth doing, and its other version. */
export const ChallengePanel = ({
  closedTitle,
  entry,
  isOpen = true,
}: Properties) => {
  const prefersEasier = useStretch((state) => state.prefersEasier);
  const challenge = entry && getChallenge(entry.challengeId);
  const { category = 'mindful', easier } = challenge ?? {};
  const showsEasier = entry !== undefined && isEasier(entry, prefersEasier);
  const {
    minutes = 1,
    text = '',
    trip,
    why,
  } = (challenge && getVersion(challenge, showsEasier)) ?? {};
  const id = entry?.id;

  const wordsStyle = useAnimatedStyle(() => ({
    opacity: withTiming(isOpen ? 1 : 0, { duration: 400 }),
  }));

  const handleSwitch = useCallback(() => {
    if (id !== undefined) {
      useStretch.getState().actions.setEasier(id, !showsEasier);
    }
  }, [id, showsEasier]);

  return (
    <View
      flexGrow={1}
      gap={spacing.$12}
    >
      <ChallengeCard
        category={category}
        closedTitle={closedTitle}
        fills
        isOpen={isOpen}
        minutes={minutes}
        text={text}
        trip={trip}
      />
      {/* It has its place from the start, so the reveal moves nothing below. */}
      <Animated.View
        accessibilityElementsHidden={!isOpen}
        importantForAccessibility={isOpen ? 'auto' : 'no-hide-descendants'}
        pointerEvents={isOpen ? 'auto' : 'none'}
        style={wordsStyle}
      >
        {why ? (
          <Words
            color="mutedForeground"
            title={why}
          />
        ) : null}
        {easier && entry?.status === 'active' ? (
          <TextAction
            onPress={handleSwitch}
            title={
              showsEasier
                ? 'Show the original version'
                : 'Show an easier version'
            }
          />
        ) : null}
      </Animated.View>
    </View>
  );
};
