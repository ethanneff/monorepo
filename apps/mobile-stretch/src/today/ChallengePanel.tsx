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
  /** For one that took the place of another: a screen reader goes to it. */
  readonly isNew?: boolean;
  readonly isOpen?: boolean;
  /** Given while the swap that brought it can be undone. */
  readonly onUndo?: () => void;
};

/** A challenge, why it is worth doing, its other version, and the way back. */
export const ChallengePanel = ({
  closedTitle,
  entry,
  isNew,
  isOpen = true,
  onUndo,
}: Properties) => {
  const hard = useStretch(({ choices }) => choices.hard);
  const challenge = entry && getChallenge(entry.challengeId);
  const { category = 'mindful', easier } = challenge ?? {};
  const showsEasier = entry !== undefined && isEasier(entry, hard);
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
        isNew={isNew}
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
        <View
          columnGap={spacing.$24}
          flexDirection="row"
          flexWrap="wrap"
        >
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
          {onUndo ? (
            <TextAction
              onPress={onUndo}
              title="Undo the swap"
            />
          ) : null}
        </View>
      </Animated.View>
    </View>
  );
};
