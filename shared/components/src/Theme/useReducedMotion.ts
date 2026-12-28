'use client';

import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// The phone answers late, so later screens start from its last answer.
const lastKnown = { isReduced: false };

/** Whether the person asked their phone for less motion. */
export const useReducedMotion = (): boolean => {
  const [isReduced, setIsReduced] = useState(lastKnown.isReduced);

  useEffect(() => {
    const update = (value: boolean) => {
      lastKnown.isReduced = value;
      setIsReduced(value);
    };
    const read = async () => {
      update(await AccessibilityInfo.isReduceMotionEnabled());
    };
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      update,
    );
    void read();
    return () => {
      subscription.remove();
    };
  }, []);

  return isReduced;
};
