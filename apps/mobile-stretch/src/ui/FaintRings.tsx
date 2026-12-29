import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { gradientForeground } from '@/theme';
import { faintRings } from './rings';

const [LARGEST] = faintRings;

/** Part of three rings, cut off by the corner of a card. */
export const FaintRings = () => (
  <View
    accessibilityElementsHidden
    alignItems="center"
    bottom={-LARGEST / 4 - spacing.$24}
    height={LARGEST}
    importantForAccessibility="no-hide-descendants"
    justifyContent="center"
    opacity={0.22}
    pointerEvents="none"
    position="absolute"
    right={-LARGEST / 4 - spacing.$24}
    width={LARGEST}
  >
    {faintRings.map((size) => (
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
