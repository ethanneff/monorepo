import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { gradientForeground } from '@/theme';
import { Glyph } from '@/ui/Glyph';
import { Words } from '@/ui/Words';
import { type Benefit } from './offerCopy';

type Properties = {
  readonly benefits: Benefit[];
  readonly isCompact?: boolean;
};

/** What Stretch+ opens, on the bright surface. */
export const BenefitList = ({ benefits, isCompact = false }: Properties) => (
  <View gap={isCompact ? spacing.$4 : spacing.$12}>
    {benefits.map(({ feature, icon, text }) => (
      <View
        accessibilityLabel={text}
        accessible
        flexDirection="row"
        gap={spacing.$12}
        key={feature}
      >
        <Glyph
          color={gradientForeground}
          name={icon}
          size={24}
        />
        <View flex={1}>
          <Words
            isOnGradient
            title={text}
          />
        </View>
      </View>
    ))}
  </View>
);
