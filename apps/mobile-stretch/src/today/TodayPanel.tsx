import { useTheme, View } from '@shared/components';
import { type ComponentProps, useEffect, useState } from 'react';
import Animated, { FadeIn } from 'react-native-reanimated';
import { type Entry } from '@/types';
import { ChallengePanel } from './ChallengePanel';

type Properties = Omit<ComponentProps<typeof ChallengePanel>, 'isNew'> & {
  /** The challenge that a swap, or taking one back, just brought. */
  readonly swappedId?: string;
};

const FADE_MS = 300;

const under = { left: 0, position: 'absolute', right: 0, top: 0 } as const;

/**
Today's challenge. A swapped one stays under the one that fades in over it, so the
largest thing on the screen is never gone.
*/
export const TodayPanel = ({
  closedTitle,
  entry,
  isOpen,
  onUndo,
  swappedId,
}: Properties) => {
  const { colors } = useTheme();
  const [firstId, setFirstId] = useState(entry?.id);
  const [last, setLast] = useState(entry);
  const [old, setOld] = useState<Entry>();
  const isSwapped = entry !== undefined && entry.id === swappedId;

  if (firstId === undefined && entry) setFirstId(entry.id);

  if (entry !== last) {
    setLast(entry);

    if (last && isSwapped && last.id !== entry.id) setOld(last);
  }

  useEffect(() => {
    if (!old) return undefined;

    const timer = setTimeout(() => {
      setOld(undefined);
    }, FADE_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [old]);

  // The first keeps its place while it is chosen, or its cover would blink.
  const getKey = (id?: string): string =>
    id === undefined || id === firstId ? 'first' : id;

  return (
    <View
      flexGrow={1}
      overflow="hidden"
    >
      {old && old.id !== entry?.id ? (
        <Animated.View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          key={getKey(old.id)}
          pointerEvents="none"
          style={under}
        >
          <ChallengePanel entry={old} />
        </Animated.View>
      ) : null}
      <Animated.View
        entering={isSwapped ? FadeIn.duration(FADE_MS) : undefined}
        key={getKey(entry?.id)}
        style={{ backgroundColor: colors.background, flexGrow: 1 }}
      >
        <ChallengePanel
          closedTitle={closedTitle}
          entry={entry}
          isNew={isSwapped}
          isOpen={isOpen}
          onUndo={onUndo}
        />
      </Animated.View>
    </View>
  );
};
