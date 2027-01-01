import { type RefObject, useCallback } from 'react';
import { type HostInstance } from 'react-native';
import {
  type KeyboardAwareScrollViewRef,
  useReanimatedKeyboardAnimation,
} from 'react-native-keyboard-controller';

/** Where a part is, in points from the edges of what shows of the page. */
export type Place = {
  /** How far its end is below the top of the footer. */
  end: number;
  /** How far the page is scrolled, as true as the rest while it still moves. */
  offset: number;
  /** What shows of the page. */
  room: number;
  /** How far its start is below the top. */
  top: number;
};

/** Finds a part of a page, over the keyboard and the footer. It answers at once. */
export const usePlace = (
  scrollRef: RefObject<KeyboardAwareScrollViewRef | null>,
  covered: number,
) => {
  const { height, progress } = useReanimatedKeyboardAnimation();

  return useCallback(
    (part: HostInstance | null, handle: (place: Place) => void) => {
      const scroll = scrollRef.current;

      const page = scroll?.getInnerViewRef();

      if (!part || !scroll || !page) return;

      scroll.measureInWindow((...[, scrollTop, , scrollHeight]) => {
        page.measureInWindow((...[, pageTop]) => {
          part.measureInWindow((...[, partTop, , partHeight]) => {
            const lift = -height.get() - covered * progress.get();
            const room = scrollHeight - lift;
            const top = partTop - scrollTop;

            handle({
              end: top + partHeight - room,
              offset: scrollTop - pageTop,
              room,
              top,
            });
          });
        });
      });
    },
    [covered, height, progress, scrollRef],
  );
};
