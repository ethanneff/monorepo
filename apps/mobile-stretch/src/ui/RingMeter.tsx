import { ProgressRing, View } from '@shared/components';
import { spacing } from '@shared/utils';
import { gradientForeground } from '@/theme';
import { MeterLines } from './MeterLines';
import { describeMeter, METER } from './meterWords';
import { OpeningRings } from './OpeningRings';
import { useTextSize } from './useTextSize';
import { Words } from './Words';

type Properties = {
  /** False while the screen still comes in, so nobody misses how it moves. */
  readonly hasArrived?: boolean;
  /** Rings open from it once it has arrived. The card around it clips them. */
  readonly hasRings?: boolean;
  /** For a meter on the screen's bright surface. */
  readonly isOnGradient?: boolean;
  /** How many of the last 7 days had something new. */
  readonly newDays: number;
  /** Where the meter was before this day. It moves from there, and says so. */
  readonly previous?: number;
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
  previous,
  size = 'large',
  value,
}: Properties) => {
  const { isLarge } = useTextSize();
  const isSmall = size === 'small';
  const ring = getRing(isSmall, isLarge);
  const shown = hasArrived ? value : (previous ?? value);
  const lines = describeMeter({ newDays, previous, value });

  return (
    <View
      alignItems={isSmall && isLarge ? 'flex-start' : 'center'}
      flexDirection={isSmall && !isLarge ? 'row' : 'column'}
      gap={spacing.$16}
    >
      <View>
        <ProgressRing
          accessibilityLabel={`${[METER, ...lines].join('. ')}.`}
          color={isOnGradient ? gradientForeground : undefined}
          size={ring.size}
          thickness={ring.thickness}
          trackColor={isOnGradient ? `${gradientForeground}40` : undefined}
          value={shown === undefined ? undefined : shown / 100}
        >
          {shown === undefined ? null : (
            <Words
              isOnGradient={isOnGradient}
              size={isSmall ? 'meterSmall' : 'meter'}
              title={String(shown)}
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
