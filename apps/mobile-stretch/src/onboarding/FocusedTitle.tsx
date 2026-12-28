import { useEffect, useRef } from 'react';
// The shared View takes no ref, and moving the focus needs one.
import {
  AccessibilityInfo,
  // eslint-disable-next-line no-restricted-imports
  View as RNView,
} from 'react-native';
import { Words } from '@/ui/Words';

type Properties = { readonly title: string };

/** The title of a part that replaced another. A screen reader goes on from here. */
export const FocusedTitle = ({ title }: Properties) => {
  const titleRef = useRef<React.ComponentRef<typeof RNView>>(null);

  useEffect(() => {
    if (titleRef.current) {
      AccessibilityInfo.sendAccessibilityEvent(titleRef.current, 'focus');
    }
  }, []);

  return (
    <RNView
      accessibilityLabel={title}
      accessibilityRole="header"
      accessible
      ref={titleRef}
    >
      <Words
        size="title"
        title={title}
      />
    </RNView>
  );
};
