import { View } from '@shared/components';
import { spacing } from '@shared/utils';
import { useMemo } from 'react';
import { selectMeter, selectStreak } from '@/store/selectors';
import { useStretch } from '@/store/store';
import { RingMeter } from '@/ui/RingMeter';
import { SectionTitle } from '@/ui/SectionTitle';
import { Words } from '@/ui/Words';
import { count } from './count';
import { DayLetters } from './DayLetters';
import { DayRow } from './DayRow';
import { getWeek, type WeekDay } from './getWeek';
import { weekdays } from './weekdays';

const states: Partial<Record<WeekDay['state'], string>> = {
  done: 'finished',
  rest: 'rest day',
  today: 'today, still open',
};

const FIRST_WORDS =
  'Each day you finish leaves a line, as long as the day felt. Two rest days a week are fine.';

const describe = (days: WeekDay[]): string =>
  days
    .flatMap(({ state }, index) => {
      const words = states[state];

      return words === undefined ? [] : `${weekdays[index]}, ${words}.`;
    })
    .join(' ');

/** The days of this week, the rest days left, and the meter. */
export const ThisWeek = ({ day }: { readonly day: string }) => {
  const entries = useStretch((state) => state.entries);
  const meter = useStretch((state) => selectMeter(state, day));
  const { current, restsLeft, total } = useStretch((state) =>
    selectStreak(state, day),
  );
  const days = useMemo(
    () => getWeek(Object.values(entries), day),
    [day, entries],
  );
  const rests =
    restsLeft === 0
      ? 'no rest days left this week'
      : `${count(restsLeft, 'rest day')} left this week`;
  const line =
    current > 0
      ? `${count(current, 'day')} in a row, ${rests}`
      : `${count(total, 'day')} saved so far`;

  return (
    <View gap={spacing.$16}>
      <SectionTitle title="This week" />
      <View
        accessibilityLabel={describe(days)}
        accessible
        gap={spacing.$4}
      >
        <DayRow days={days} />
        <DayLetters today={days.findIndex((weekDay) => weekDay.day === day)} />
      </View>
      <Words
        color="mutedForeground"
        title={total > 1 ? line : FIRST_WORDS}
      />
      <RingMeter
        size="small"
        value={meter ?? 0}
      />
    </View>
  );
};
