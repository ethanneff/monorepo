import { Gradient } from '@shared/components';
import { spacing } from '@shared/utils';
import { type ReactNode, useEffect, useRef } from 'react';
// The shared View takes no ref, and moving the focus needs one.
import {
  AccessibilityInfo,
  // eslint-disable-next-line no-restricted-imports
  View as RNView,
} from 'react-native';
import { gradients } from '@/theme';
import { OpeningRings } from '@/ui/OpeningRings';
import { Words } from '@/ui/Words';

type Properties = {
  readonly children?: ReactNode;
  /** For one that replaced something: rings open, and a screen reader goes here. */
  readonly isNew?: boolean;
  readonly lead?: string;
  readonly title: string;
};

const RADIUS = 28;

/** The one bright surface of a Stretch+ screen, with its title. */
export const Hero = ({ children, isNew = false, lead, title }: Properties) => {
  const titleRef = useRef<React.ComponentRef<typeof RNView>>(null);

  useEffect(() => {
    if (isNew && titleRef.current) {
      AccessibilityInfo.sendAccessibilityEvent(titleRef.current, 'focus');
    }
  }, [isNew]);

  return (
    <Gradient
      borderCurve="continuous"
      borderRadius={RADIUS}
      gap={spacing.$16}
      overflow="hidden"
      padding={spacing.$24}
      stops={gradients.dusk}
    >
      <RNView
        accessibilityLabel={title}
        accessibilityRole="header"
        accessible
        ref={titleRef}
      >
        <Words
          isOnGradient
          size="title"
          title={title}
        />
      </RNView>
      {lead === undefined ? null : (
        <Words
          isOnGradient
          title={lead}
        />
      )}
      {children}
      {isNew ? <OpeningRings /> : null}
    </Gradient>
  );
};
