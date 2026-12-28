import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { now } from '@/clock';
import { useAppNavigation } from '@/navigation/routes';

const getNextHour = (time: number): number => {
  const date = new Date(time);

  date.setHours(date.getHours() + 1, 0, 0, 0);

  return date.getTime();
};

/**
The time, kept fresh each hour, when the app comes to the front, and when the
screen does. So a day begins at midnight in an app that stays open.
*/
export const useNow = (): number => {
  const navigation = useAppNavigation();
  const [time, setTime] = useState(now);

  const refresh = useCallback(() => {
    setTime(now());
  }, []);

  useEffect(() => {
    const timer = setTimeout(refresh, getNextHour(time) - now());
    const front = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refresh();
      }
    });

    const focus = navigation.addListener('focus', refresh);

    return () => {
      clearTimeout(timer);
      front.remove();
      focus();
    };
  }, [navigation, refresh, time]);

  return time;
};
