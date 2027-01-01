import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { DayMark } from './DayMark';
import { type WeekDay } from './getWeek';

type Properties = {
  /** The same in words. */
  readonly accessibilityLabel: string;
  readonly days: WeekDay[];
};

/** Seven days, from Monday to Sunday. */
export const DayRow = ({ accessibilityLabel, days }: Properties) => (
  <View
    accessibilityLabel={accessibilityLabel}
    accessible
    flexDirection="row"
    gap={spacing.$4}
  >
    {days.map(({ day, length, state }) => (
      <DayMark
        key={day}
        length={length}
        state={state}
      />
    ))}
  </View>
);
