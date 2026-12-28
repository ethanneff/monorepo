import { Gradient } from '@shared/components';
import { spacing } from '@shared/utils';
import { type ReactNode } from 'react';
import { type ViewStyle } from 'react-native';
import { cardShape, gradients } from '@/theme';
import { OpeningRings } from './OpeningRings';

type Properties = {
  /** Read out as one thing, instead of each part by itself. */
  readonly accessibilityLabel?: string;
  readonly children: ReactNode;
  readonly colors?: keyof typeof gradients;
  /** Grows into the room its parent has. */
  readonly fills?: boolean;
  /** Rings open over it once, for something finished. */
  readonly hasRings?: boolean;
  /** With less room inside, for a card that shares a short screen. */
  readonly isCompact?: boolean;
  readonly justifyContent?: ViewStyle['justifyContent'];
  readonly minHeight?: number;
};

/** The one bright surface of a screen. Its corners and gaps are the same everywhere. */
export const GradientCard = ({
  accessibilityLabel,
  children,
  colors = 'dusk',
  fills = false,
  hasRings = false,
  isCompact = false,
  justifyContent,
  minHeight,
}: Properties) => (
  <Gradient
    accessibilityLabel={accessibilityLabel}
    accessible={accessibilityLabel !== undefined}
    flexGrow={fills ? 1 : 0}
    gap={isCompact ? spacing.$12 : spacing.$16}
    justifyContent={justifyContent}
    minHeight={minHeight}
    padding={isCompact ? spacing.$16 : spacing.$24}
    stops={gradients[colors]}
    style={cardShape}
  >
    {children}
    {hasRings ? <OpeningRings /> : null}
  </Gradient>
);
