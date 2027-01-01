import { useReducedMotion } from '@shared/components';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  type HostInstance,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import {
  type KeyboardAwareScrollViewRef,
  useReanimatedKeyboardAnimation,
} from 'react-native-keyboard-controller';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { type Reveal } from './reveal';
import { type Place, usePlace } from './usePlace';

type Options = {
  /** What the keyboard hides of the page before it reaches the footer. */
  covered: number;
  /** The empty room after the last part. */
  paddingBottom: number;
};

/** Between a part and the edge it is scrolled away from. */
const MARGIN = 16;

/** What shows between the top of a page and its footer, wherever that is now. */
export const useScrollRoom = ({ covered, paddingBottom }: Options) => {
  const ref = useRef<KeyboardAwareScrollViewRef>(null);
  const partRef = useRef<HostInstance>(null);
  const listenersRef = useRef(new Set<() => void>());
  const content = useSharedValue(0);
  const offset = useSharedValue(0);
  const room = useSharedValue(0);
  const { height, progress } = useReanimatedKeyboardAnimation();
  const isReduced = useReducedMotion();
  const glidesRef = useRef(!isReduced);

  // Kept aside, so a change of the setting doesn't bring a part back into view.
  useEffect(() => {
    glidesRef.current = !isReduced;
  }, [isReduced]);

  const below = useDerivedValue(() => {
    const lift = -height.value - covered * progress.value;

    return content.value - paddingBottom - offset.value - room.value + lift;
  });

  const find = usePlace(ref, covered);

  const reveal = useMemo((): Reveal => {
    const move = (from: number, by: number) => {
      if (by === 0) return;

      ref.current?.scrollTo({
        animated: glidesRef.current,
        y: Math.max(0, from + by),
      });
    };
    // Never so far that its first line leaves at the top.
    const getMove = ({ end, top }: Place) =>
      Math.max(0, Math.min(end + MARGIN, top - MARGIN));

    return {
      cuts: (part) => {
        let isCut = false;

        find(part, ({ end }) => {
          isCut = end > 0;
        });

        return isCut;
      },
      end: (part) => {
        find(part, ({ end, offset: from }) => {
          move(from, Math.max(0, end + MARGIN));
        });
      },
      // Its first line may be gone already, when someone types far below it.
      follow: (part) => {
        partRef.current = part;
        find(part, (place) => {
          move(place.offset, getMove(place));
        });
      },
      show: (part) => {
        find(part, (place) => {
          const by = place.top < MARGIN ? place.top - MARGIN : getMove(place);

          move(place.offset, by);
        });
      },
      start: (part) => {
        find(part, ({ offset: from, room: all, top }) => {
          move(from, top < 0 || top > all / 2 ? top - MARGIN : 0);
        });
      },
      watch: (listener) => {
        listenersRef.current.add(listener);

        return () => {
          listenersRef.current.delete(listener);
        };
      },
    };
  }, [find]);

  const followAgain = useCallback(() => {
    reveal.follow(partRef.current);
  }, [reveal]);

  const handleContentSizeChange = useCallback(
    (_width: number, contentHeight: number) => {
      content.set(contentHeight);
    },
    [content],
  );

  const handleLayout = useCallback(
    ({ nativeEvent }: LayoutChangeEvent) => {
      room.set(nativeEvent.layout.height);
      for (const listener of listenersRef.current) listener();
    },
    [room],
  );

  const handleScroll = useCallback(
    ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.set(nativeEvent.contentOffset.y);
    },
    [offset],
  );

  return {
    below,
    followAgain,
    reveal,
    scrollProperties: {
      onContentSizeChange: handleContentSizeChange,
      onLayout: handleLayout,
      onScroll: handleScroll,
      ref,
    },
  };
};
