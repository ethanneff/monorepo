import { use, useEffect, useRef } from 'react';
import { AccessibilityInfo, type HostInstance } from 'react-native';
import { RevealContext } from './reveal';

/**
By then the part is on the screen. A phone told about it any sooner doesn't find
it, and its screen reader starts over at the back button.
*/
export const NEW_PART_MS = 300;

/**
For a part that replaced another one on the same screen. Give the ref to its
title, or to its first words when it has none. The page scrolls there, and a
screen reader goes on from there. `Heading` and what is built on it do this with
`isNew`.
*/
export const useNewPart = (isNew: boolean) => {
  const { start } = use(RevealContext);
  const ref = useRef<HostInstance>(null);

  useEffect(() => {
    if (!isNew) return undefined;

    const timer = setTimeout(() => {
      if (!ref.current) return;

      start(ref.current);
      AccessibilityInfo.sendAccessibilityEvent(ref.current, 'focus');
    }, NEW_PART_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [isNew, start]);

  return ref;
};
