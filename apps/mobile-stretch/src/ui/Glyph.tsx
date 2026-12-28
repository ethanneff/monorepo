import { Icon, type IconName, View } from '@shared/components';
import { useTextSize } from './useTextSize';

type Properties = {
  readonly color: string;
  readonly name: IconName;
  readonly size: number;
};

const MOST = 1.5;

/** An icon beside words that say the same. It grows with them and is not read out. */
export const Glyph = ({ color, name, size }: Properties) => {
  const { fontScale } = useTextSize();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Icon
        color={color}
        name={name}
        size={size * Math.min(MOST, Math.max(1, fontScale))}
      />
    </View>
  );
};
