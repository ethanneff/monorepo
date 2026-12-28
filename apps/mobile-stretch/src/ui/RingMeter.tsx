import { ProgressRing, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useEffect, useState } from 'react';
import { gradientForeground } from '@/theme';
import { useTextSize } from './useTextSize';
import { Words } from './Words';

type Properties = {
  /** For a meter on the screen's bright surface. */
  readonly isOnGradient?: boolean;
  /** Where the meter was, so it grows from there. */
  readonly previous?: number;
  readonly size?: 'large' | 'small';
  /** From 0 to 100. */
  readonly value: number;
};

const NAME = 'Time Expansion Meter';
const PAUSE_MS = 300;

const getMeaning = (value: number): string => {
  if (value <= 0) return 'Finish a challenge to start it';
  if (value < 40) return 'This week went by quickly';

  return value < 70 ? 'This week is opening up' : 'This week felt wide open';
};

export const RingMeter = ({
  isOnGradient = false,
  previous,
  size = 'large',
  value,
}: Properties) => {
  const [shown, setShown] = useState(previous ?? value);
  const { isLarge } = useTextSize();
  const isSmall = size === 'small';
  const smallSize = isLarge ? 104 : 72;
  const meaning = getMeaning(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShown(value);
    }, PAUSE_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [value]);

  return (
    <View
      alignItems={isSmall && isLarge ? 'flex-start' : 'center'}
      flexDirection={isSmall && !isLarge ? 'row' : 'column'}
      gap={spacing.$16}
    >
      <ProgressRing
        accessibilityLabel={`${NAME}. ${meaning}`}
        color={isOnGradient ? gradientForeground : undefined}
        size={isSmall ? smallSize : 184}
        thickness={isSmall ? 7 : 16}
        trackColor={isOnGradient ? `${gradientForeground}40` : undefined}
        value={shown / 100}
      >
        <Words
          isOnGradient={isOnGradient}
          size={isSmall ? 'meterSmall' : 'meter'}
          title={String(value)}
        />
      </ProgressRing>
      <View
        accessibilityElementsHidden
        alignItems={isSmall ? 'flex-start' : 'center'}
        flexShrink={1}
        gap={spacing.$2}
        importantForAccessibility="no-hide-descendants"
      >
        <Words
          isOnGradient={isOnGradient}
          size="strong"
          textAlign={isSmall ? 'left' : 'center'}
          title={meaning}
        />
        <Words
          isOnGradient={isOnGradient}
          size="detail"
          textAlign={isSmall ? 'left' : 'center'}
          title={NAME}
        />
      </View>
    </View>
  );
};
