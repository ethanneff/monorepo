import { ProgressRing, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { gradientForeground } from '@/theme';
import { MeterLines } from './MeterLines';
import { describeMeter, METER } from './meterWords';
import { OpeningRings } from './OpeningRings';
import { useTextSize } from './useTextSize';
import { Words } from './Words';

type Properties = {
  /** False while the screen still comes in, so nobody misses its rings. */
  readonly hasArrived?: boolean;
  /** Rings open from it once it has arrived. The card around it clips them. */
  readonly hasRings?: boolean;
  /** For a meter on the screen's bright surface. */
  readonly isOnGradient?: boolean;
  /** How many of the last 7 days had something new. */
  readonly newDays: number;
  readonly size?: 'large' | 'small';
  /** From 0 to 100, or nothing until someone says how a day felt. */
  readonly value?: number;
};

const getRing = (isSmall: boolean, isLarge: boolean) => {
  if (!isSmall) return { size: 152, thickness: 14 };

  return { size: isLarge ? 104 : 72, thickness: 7 };
};

/** How the days with something new felt, and how many there were. */
export const RingMeter = ({
  hasArrived = true,
  hasRings = false,
  isOnGradient = false,
  newDays,
  size = 'large',
  value,
}: Properties) => {
  const { isLarge } = useTextSize();
  const isSmall = size === 'small';
  const ring = getRing(isSmall, isLarge);
  const lines = describeMeter({ newDays, value });

  return (
    <View
      alignItems={isSmall && isLarge ? 'flex-start' : 'center'}
      flexDirection={isSmall && !isLarge ? 'row' : 'column'}
      gap={isSmall ? spacing.$12 : spacing.$16}
    >
      <View>
        <ProgressRing
          accessibilityLabel={`${[METER, ...lines].join('. ')}.`}
          color={isOnGradient ? gradientForeground : undefined}
          size={ring.size}
          thickness={ring.thickness}
          trackColor={isOnGradient ? `${gradientForeground}40` : undefined}
          value={value === undefined ? undefined : value / 100}
        >
          {value === undefined ? null : (
            <Words
              isOnGradient={isOnGradient}
              size={isSmall ? 'meterSmall' : 'meter'}
              title={String(value)}
            />
          )}
        </ProgressRing>
        {hasRings && hasArrived ? <OpeningRings /> : null}
      </View>
      <MeterLines
        isOnGradient={isOnGradient}
        isSmall={isSmall}
        lines={lines}
      />
    </View>
  );
};
