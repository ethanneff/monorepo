import { useReducedMotion, View } from '@shared/components';
import { OpeningRing } from './OpeningRing';
import { closedRings } from './rings';

/** The last of three is open after 400 ms. */
const STAGGER_MS = 50;

/**
Rings that open outward once, when this appears, over a gradient that clips
them. For something finished or revealed, and nothing else.
*/
export const OpeningRings = () => {
  const isReduced = useReducedMotion();

  return isReduced ? null : (
    <View
      absoluteFillObject
      alignItems="center"
      justifyContent="center"
      pointerEvents="none"
    >
      {closedRings.map((size, index) => (
        <OpeningRing
          delay={index * STAGGER_MS}
          from={size}
          key={size}
        />
      ))}
    </View>
  );
};
