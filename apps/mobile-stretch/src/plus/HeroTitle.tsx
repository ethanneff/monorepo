import { useCallback } from 'react';
// The shared View takes no ref, and moving the focus needs one.
import {
  AccessibilityInfo,
  // eslint-disable-next-line no-restricted-imports
  View as RNView,
} from 'react-native';
import { Words } from '@/ui/Words';

type Properties = {
  readonly isCompact: boolean;
  /** Whether a screen reader goes here when it appears. */
  readonly isFocused: boolean;
  readonly title: string;
};

export const HeroTitle = ({ isCompact, isFocused, title }: Properties) => {
  const focus = useCallback(
    (view: null | React.ComponentRef<typeof RNView>) => {
      if (view) {
        AccessibilityInfo.sendAccessibilityEvent(view, 'focus');
      }
    },
    [],
  );

  return (
    <RNView
      accessibilityLabel={title}
      accessibilityRole="header"
      accessible
      ref={isFocused ? focus : undefined}
    >
      <Words
        isOnGradient
        size={isCompact ? 'section' : 'title'}
        title={title}
      />
    </RNView>
  );
};
