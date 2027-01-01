import { useMemo } from 'react';
import { useStretch } from '@/store/store';
import { type PutAway } from './deletionText';

/** What others kept here when they signed out. It can't change on this screen. */
export const usePutAway = (): PutAway =>
  useMemo(() => {
    const { countPutAway, countPutAwayDays } = useStretch.getState().actions;

    return { days: countPutAwayDays(), people: countPutAway() };
  }, []);
