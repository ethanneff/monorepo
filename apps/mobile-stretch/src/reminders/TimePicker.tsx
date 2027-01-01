import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useCallback } from 'react';
import { Platform } from 'react-native';
import { icons } from '@/ui/icons';
import { useTextSize } from '@/ui/useTextSize';
import { Words } from '@/ui/Words';
import { formatTime } from './formatTime';
import { TimePreset } from './TimePreset';
import { TimeStep } from './TimeStep';

type Properties = {
  readonly onChange: (time: Time) => void;
  readonly value: Time;
};

type Time = { hour: number; minute: number };

/**
Only alarm clocks and calendars may ask Android for exact alarms, by Google Play's
rules. For any other app Android picks the moment, to save battery.
*/
const LATE =
  Platform.OS === 'android'
    ? 'Android can bring it a little later, to save battery.'
    : undefined;

const STEP = 30;
const DAY = 24 * 60;

const presets: { time: Time; title: string }[] = [
  { time: { hour: 9, minute: 0 }, title: 'Morning' },
  { time: { hour: 12, minute: 30 }, title: 'Midday' },
  { time: { hour: 19, minute: 0 }, title: 'Evening' },
];

const move = ({ hour, minute }: Time, by: number): Time => {
  const total = (hour * 60 + minute + by + DAY) % DAY;

  return { hour: Math.floor(total / 60), minute: total % 60 };
};

/** Picks a time of day: one tap for a usual one, then half an hour at a time. */
export const TimePicker = ({ onChange, value }: Properties) => {
  const { isLarge } = useTextSize();
  const time = formatTime(value);

  const change = useCallback(
    (next: Time) => () => {
      onChange(next);
    },
    [onChange],
  );

  return (
    <View gap={spacing.$16}>
      <View
        alignItems="center"
        flexDirection="row"
        gap={spacing.$12}
        justifyContent="space-between"
      >
        <TimeStep
          icon={icons.less}
          onPress={change(move(value, -STEP))}
          title="Half an hour earlier"
          value={time}
        />
        <Words
          size="number"
          style={{ flexShrink: 1 }}
          textAlign="center"
          title={time}
        />
        <TimeStep
          icon={icons.more}
          onPress={change(move(value, STEP))}
          title="Half an hour later"
          value={time}
        />
      </View>
      <View
        accessibilityLabel="Time of day"
        accessibilityRole="radiogroup"
        flexDirection={isLarge ? 'column' : 'row'}
        gap={spacing.$8}
      >
        {presets.map((preset) => (
          <TimePreset
            isChecked={formatTime(preset.time) === time}
            key={preset.title}
            onPress={change(preset.time)}
            time={preset.time}
            title={preset.title}
          />
        ))}
      </View>
      {LATE ? (
        <Words
          size="detail"
          title={LATE}
        />
      ) : null}
    </View>
  );
};
