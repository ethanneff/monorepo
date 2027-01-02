import { now } from '@shared/time';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

const MINUTE = 60_000;

/** The time, kept up with while the screen is open. */
export const useNow = (): number => {
  const [time, setTime] = useState(now);

  useEffect(() => {
    const update = (): void => {
      setTime(now());
    };
    const timer = setInterval(update, MINUTE);
    const front = AppState.addEventListener('change', update);

    return () => {
      clearInterval(timer);
      front.remove();
    };
  }, []);

  return time;
};
