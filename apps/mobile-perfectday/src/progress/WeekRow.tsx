import { View } from '@shared/components';
import { useCallback } from 'react';
import { useAppNavigation } from '@/navigation/routes';
import { getFirstDay } from '@/rules/misses';
import { getWeek } from '@/rules/weeks';
import { useDay } from '@/store/store';
import { CalendarDay } from './CalendarDay';

/** The seven days of one week. Each day so far opens. */
export const WeekRow = ({
  from,
  today,
}: {
  readonly from: string;
  readonly today: string;
}) => {
  const state = useDay();
  const navigation = useAppNavigation();
  const first = getFirstDay(state) ?? today;
  const open = useCallback(
    (day: string) => {
      if (day === today) {
        navigation.navigate('Tabs', { screen: 'My day' });
      } else {
        navigation.navigate('PastDay', { day });
      }
    },
    [navigation, today],
  );

  return (
    <View
      flexDirection="row"
      justifyContent="space-between"
    >
      {getWeek(state, from, today).map(({ day, kind }) => (
        <CalendarDay
          day={day}
          isOpen={first <= day && day <= today}
          key={day}
          kind={day < first ? 'later' : kind}
          onOpen={open}
        />
      ))}
    </View>
  );
};
