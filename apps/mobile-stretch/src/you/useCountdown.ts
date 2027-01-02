import { now } from '@shared/time';
import { useEffect, useState } from 'react';

/** The seconds left of a wait that began at a moment, in milliseconds. */
export const useCountdown = (start: number, length: number): number => {
  const [time, setTime] = useState(now);
  const left = Math.max(0, start + length - Math.max(time, start));

  useEffect(() => {
    const timer = setInterval(() => {
      const next = now();

      setTime(next);

      if (next >= start + length) {
        clearInterval(timer);
      }
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [length, start]);

  return Math.ceil(left / 1000);
};
