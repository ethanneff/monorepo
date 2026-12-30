import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { gradientForeground } from '@/theme';
import { faintRings } from './rings';

const [LARGEST] = faintRings;

type Properties = {
  /** How wide the largest one is. */
  readonly width: number;
};

/** Part of three rings, cut off by the corner of a card. */
export const FaintRings = ({ width }: Properties) => (
  <View
    accessibilityElementsHidden
    alignItems="center"
    bottom={-width / 4 - spacing.$24}
    height={width}
    importantForAccessibility="no-hide-descendants"
    justifyContent="center"
    opacity={0.22}
    pointerEvents="none"
    position="absolute"
    right={-width / 4 - spacing.$24}
    width={width}
  >
    {faintRings
      .map((size) => (size * width) / LARGEST)
      .map((size) => (
        <View
          borderColor={gradientForeground}
          borderRadius={size / 2}
          borderWidth={2.5}
          height={size}
          key={size}
          position="absolute"
          width={size}
        />
      ))}
  </View>
);
