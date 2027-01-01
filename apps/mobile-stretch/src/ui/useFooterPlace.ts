import { type ReactNode, useCallback, useState } from 'react';
import { type LayoutChangeEvent } from 'react-native';
import { useTextSize } from './useTextSize';

/** The most of the screen a footer may keep at large text. */
const MOST = 0.4;

/**
Where the footer of a page goes. One that would leave too little to read at large
text comes at the end of the page instead. `around` is the empty room it has at
the bottom of the screen, so its height counts the same in both places.
*/
export const useFooterPlace = (footer: ReactNode, around: number) => {
  const { height: screen, isLarge, isShort } = useTextSize();
  const [height, setHeight] = useState(0);

  const handlePinned = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
    setHeight(nativeEvent.layout.height);
  }, []);

  const handleInside = useCallback(
    ({ nativeEvent }: LayoutChangeEvent) => {
      setHeight(nativeEvent.layout.height + around);
    },
    [around],
  );

  const isInside = isLarge && height > screen * MOST;

  return {
    handleInside,
    handlePinned,
    isPinned: Boolean(footer) && !isInside,
    /** The second action leaves first, on any short screen. */
    isSecondInside: isInside || (isLarge && isShort),
    /** What it takes of the page. */
    room: isInside ? 0 : height,
  };
};
