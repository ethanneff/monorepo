import { View } from '@shared/components';
import { gradientForeground } from '@/theme';

/** The rings of the app's icon, as shares of its size. The last is a dot. */
const RINGS = [
  { down: 0, share: 1, width: 0.09 },
  { down: 0.08, share: 0.56, width: 0.09 },
  { down: 0.115, share: 0.21, width: 0.105 },
];

/** Oddquest's mark, beside its name. */
export const RingsMark = ({ size }: { readonly size: number }) => (
  <View
    height={size}
    width={size}
  >
    {RINGS.map(({ down, share, width }) => (
      <View
        borderColor={gradientForeground}
        borderRadius={(size * share) / 2}
        borderWidth={size * width}
        height={size * share}
        key={share}
        left={(size * (1 - share)) / 2}
        position="absolute"
        top={size * ((1 - share) / 2 + down)}
        width={size * share}
      />
    ))}
  </View>
);
