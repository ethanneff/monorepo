import { View } from '@shared/components';
import { useCallback } from 'react';
import { Words } from '@/ui/Words';
import { DayToggle } from './DayToggle';

const ALL = [0, 1, 2, 3, 4, 5, 6];

type Properties = {
  readonly onChange: (days: number[] | undefined) => void;
  /** Without them, it comes up every day. */
  readonly value?: number[];
};

/** The days of the week a block comes up. One always stays. */
export const DaysField = ({ onChange, value = ALL }: Properties) => {
  const toggle = useCallback(
    (day: number) => {
      const next = value.includes(day)
        ? value.filter((other) => other !== day)
        : [...value, day].sort((a, b) => a - b);

      if (next.length > 0) {
        onChange(next.length === ALL.length ? undefined : next);
      }
    },
    [onChange, value],
  );

  return (
    <View gap={6}>
      <Words
        title="Days"
        variant="note"
      />
      <View
        flexDirection="row"
        justifyContent="space-between"
        marginHorizontal={-12}
      >
        {ALL.map((day) => (
          <DayToggle
            day={day}
            isOn={value.includes(day)}
            key={day}
            onToggle={toggle}
          />
        ))}
      </View>
    </View>
  );
};
