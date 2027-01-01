import { useEffect, useState } from 'react';
import { useAppNavigation } from '@/navigation/routes';

/** For a screen that came in without telling, so nothing waits forever. */
const LATEST_MS = 800;

/** Whether the screen is done coming in, so nobody misses what moves on it. */
export const useArrival = (): boolean => {
  const navigation = useAppNavigation();
  const [hasArrived, setHasArrived] = useState(false);

  useEffect(() => {
    const arrive = () => {
      setHasArrived(true);
    };

    const timer = setTimeout(arrive, LATEST_MS);
    const stop = navigation.addListener('transitionEnd', arrive);

    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [navigation]);

  return hasArrived;
};
