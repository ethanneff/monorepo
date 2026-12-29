import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useMemo } from 'react';
import { useStretch } from '@/store/store';
import { formatDay } from '@/ui/formatDay';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { count } from './count';
import { DayLetters } from './DayLetters';
import { DayRow } from './DayRow';
import { describeDays } from './describeDays';
import { getMonth } from './getWeek';

/** Every day of the first month, as long as it felt. */
export const MonthPart = ({ day }: { readonly day: string }) => {
  const entries = useStretch((state) => state.entries);
  const weeks = useMemo(
    () => getMonth(Object.values(entries), day),
    [day, entries],
  );
  const saved = weeks.flat().filter(({ state }) => state === 'done').length;

  return (
    <View gap={spacing.$8}>
      <SectionTitle title="Your days so far" />
      <Words
        color="mutedForeground"
        title={`${count(saved, 'day')} saved in ${count(weeks.length, 'week')}`}
      />
      <DayLetters />
      {weeks.map((days) => (
        <DayRow
          accessibilityLabel={`Week of ${formatDay(days[0].day)}. ${describeDays(days)}`}
          days={days}
          key={days[0].day}
        />
      ))}
    </View>
  );
};
