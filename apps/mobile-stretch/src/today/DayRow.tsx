import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { DayMark } from './DayMark';
import { type WeekDay } from './getWeek';

/** Seven days, from Monday to Sunday. */
export const DayRow = ({ days }: { readonly days: WeekDay[] }) => (
  <View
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
