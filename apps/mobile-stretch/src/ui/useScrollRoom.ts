import { type Ref, useCallback, useImperativeHandle, useRef } from 'react';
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

type Options = {
  /** What the keyboard hides of the page before it reaches the footer. */
  covered: number;
  /** The empty room after the last part. */
  paddingBottom: number;
  scrollRef?: Ref<KeyboardAwareScrollViewRef>;
};

/** Between a part and the edge it is scrolled away from. */
const MARGIN = 16;

/** What shows between the top of a page and its footer, wherever that is now. */
export const useScrollRoom = ({
  covered,
  paddingBottom,
  scrollRef,
}: Options) => {
  const ref = useRef<KeyboardAwareScrollViewRef>(null);
  const partRef = useRef<HostInstance>(null);
  const content = useSharedValue(0);
  const offset = useSharedValue(0);
  const room = useSharedValue(0);
  const { height, progress } = useReanimatedKeyboardAnimation();

  useImperativeHandle(scrollRef, () => {
    if (!ref.current) throw new Error('The page has nothing to scroll');

    return ref.current;
  }, []);

  const below = useDerivedValue(() => {
    const lift = -height.value - covered * progress.value;

    return content.value - paddingBottom - offset.value - room.value + lift;
  });

  const reveal = useCallback(
    (part: HostInstance | null) => {
      const scroll = ref.current;

      partRef.current = part;

      if (!part || !scroll) return;

      scroll.measureInWindow((...[, scrollTop, , scrollHeight]) => {
        part.measureInWindow((...[, top, , partHeight]) => {
          const lift = -height.get() - covered * progress.get();
          const end = scrollTop + scrollHeight - lift - MARGIN;
          // Never so far that its first line leaves at the top.
          const move = Math.min(
            top + partHeight - end,
            top - scrollTop - MARGIN,
          );

          if (move > 0) {
            scroll.scrollTo({ animated: true, y: offset.get() + move });
          }
        });
      });
    },
    [covered, height, offset, progress],
  );

  const revealAgain = useCallback(() => {
    reveal(partRef.current);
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
    reveal,
    revealAgain,
    scrollProperties: {
      onContentSizeChange: handleContentSizeChange,
      onLayout: handleLayout,
      onScroll: handleScroll,
      ref,
    },
  };
};
