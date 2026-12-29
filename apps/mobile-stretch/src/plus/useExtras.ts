import { useEffect, useMemo } from 'react';
import { type ExtrasOffer, offerExtras } from '@/challenges/pickExtras';
import { isLight } from '@/challenges/pickPool';
import { getLocal, now } from '@/clock';
import { getDay } from '@/rules/days';
import { useStretch } from '@/store/store';
import { type Category } from '@/types';

type Filter = { category?: Category; minutes?: number };

/** Challenges that fit now and are not today's own, and what else there is when few are left. */
export const useExtras = (
  { category, minutes }: Filter,
  isPlus: boolean,
): ExtrasOffer => {
  const choices = useStretch((state) => state.choices);
  const entries = useStretch((state) => state.entries);
  const today = getDay(now());
  const isDaytime = isLight(getLocal(now()).hour);

  // Today's challenge is chosen first, so no extra can be the same one.
  useEffect(() => {
    useStretch.getState().actions.openToday(isPlus);
  }, [isPlus, today]);

  return useMemo(
    () =>
      offerExtras({
        category,
        choices,
        entries: Object.values(entries),
        isLight: isDaytime,
        minutes,
        today,
      }),
    [category, choices, entries, isDaytime, minutes, today],
  );
};
