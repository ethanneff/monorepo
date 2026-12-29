import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';

/** By then a screen reader is on the title of the new screen. */
const LATER_MS = 1000;

/**
Says what the day brought once the screen is there. Any sooner, and the screen
reader cuts it off to read the title. It waits for its turn after that title.
*/
export const useSpokenReward = (text: string, hasArrived: boolean): void => {
  useEffect(() => {
    if (!hasArrived || text === '') return undefined;

    const timer = setTimeout(() => {
      AccessibilityInfo.announceForAccessibilityWithOptions(text, {
        queue: true,
      });
    }, LATER_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [hasArrived, text]);
};
