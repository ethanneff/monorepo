import { View } from '@shared/components';
import { addDays, getWeekStart } from '@shared/time';
import { useCallback, useState } from 'react';
import { getFirstDay } from '@/rules/misses';
import { useDay } from '@/store/store';
import { formatDay } from '@/ui/format';
import { Words } from '@/ui/Words';
import { CalendarArrow } from './CalendarArrow';
import { WeekRow } from './WeekRow';

const WEEKS = [3, 2, 1, 0];
const PAGE = WEEKS.length * 7;

/**
The four weeks before this one, and further back in steps of four. A month would be
empty on its first days. Each day opens.
*/
export const Calendar = ({ today }: { readonly today: string }) => {
  const state = useDay();
  const newest = addDays(getWeekStart(today), -7);
  const [last, setLast] = useState(newest);
  const first = getFirstDay(state) ?? today;
  const from = addDays(last, 7 - PAGE);

  const goBack = useCallback(() => {
    setLast(addDays(last, -PAGE));
  }, [last]);
  const goOn = useCallback(() => {
    setLast(addDays(last, PAGE));
  }, [last]);
  return first > addDays(newest, 6) ? null : (
    <View gap={4}>
      <Words
        title="Weeks before"
        variant="section"
      />
      <View
        alignItems="center"
        flexDirection="row"
        justifyContent="space-between"
      >
        <CalendarArrow
          isOff={from <= first}
          name="Earlier weeks"
          onPress={goBack}
          way="left"
        />
        <Words
          color="mutedForeground"
          title={`${formatDay(from)} to ${formatDay(addDays(last, 6))}`}
        />
        <CalendarArrow
          isOff={last >= newest}
          name="Later weeks"
          onPress={goOn}
          way="right"
        />
      </View>
      {WEEKS.map((back) => (
        <WeekRow
          from={addDays(last, -7 * back)}
          key={back}
          today={today}
        />
      ))}
    </View>
  );
};
