import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { METER } from './meterWords';
import { Words } from './Words';

type Properties = {
  readonly isOnGradient: boolean;
  readonly isSmall: boolean;
  readonly lines: string[];
};

/** What the meter says, beside or under its ring, which reads it out. */
export const MeterLines = ({ isOnGradient, isSmall, lines }: Properties) => (
  <View
    accessibilityElementsHidden
    alignItems={isSmall ? 'flex-start' : 'center'}
    flexShrink={1}
    gap={spacing.$2}
    importantForAccessibility="no-hide-descendants"
  >
    {[...lines, METER].map((title, index) => (
      <Words
        isOnGradient={isOnGradient}
        key={title}
        size={index === 0 ? 'strong' : 'detail'}
        textAlign={isSmall ? 'left' : 'center'}
        title={title}
      />
    ))}
  </View>
);
