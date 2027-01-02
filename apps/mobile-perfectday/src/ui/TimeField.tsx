import { useTheme, View } from '@shared/components';
import { useCallback } from 'react';
import { getMinutes, toClock } from '@/rules/day';
import { radius } from '@/theme';
import { type Clock } from '@/types';
import { BigButton } from './BigButton';
import { formatClock } from './format';
import { Words } from './Words';

type Properties = {
  readonly onChange: (time: Clock | undefined) => void;
  /** Where to begin when there is no time yet. */
  readonly start: Clock;
  readonly time?: Clock;
};

const STEP = 15;
const DAY = 24 * 60;

/** Turns a reminder on or off, and moves its time in quarters of an hour. */
export const TimeField = ({ onChange, start, time }: Properties) => {
  const { colors } = useTheme();
  const move = useCallback(
    (by: number) => {
      onChange(toClock((getMinutes(time ?? start) + by + DAY) % DAY));
    },
    [onChange, start, time],
  );
  const turnOn = useCallback(() => {
    move(0);
  }, [move]);
  const turnOff = useCallback(() => {
    onChange(undefined);
  }, [onChange]);
  const goEarlier = useCallback(() => {
    move(-STEP);
  }, [move]);
  const goLater = useCallback(() => {
    move(STEP);
  }, [move]);

  if (!time) {
    return (
      <BigButton
        label={`Remind me at ${formatClock(start)}`}
        onPress={turnOn}
        small
        tone="line"
      />
    );
  }

  return (
    <View
      borderColor={colors.input}
      borderRadius={radius.box}
      borderWidth={1.5}
      gap={10}
      padding={14}
    >
      <Words
        align="center"
        strong
        title={`Reminder at ${formatClock(time)}`}
      />
      <View
        flexDirection="row"
        flexWrap="wrap"
        gap={8}
        justifyContent="center"
      >
        <BigButton
          hint="15 minutes earlier"
          label="Earlier"
          onPress={goEarlier}
          small
          tone="line"
        />
        <BigButton
          hint="15 minutes later"
          label="Later"
          onPress={goLater}
          small
          tone="line"
        />
        <BigButton
          hint="Turn this reminder off"
          label="Turn off"
          onPress={turnOff}
          small
          tone="quiet"
        />
      </View>
    </View>
  );
};
