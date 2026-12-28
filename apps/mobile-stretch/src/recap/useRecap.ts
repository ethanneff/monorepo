import { useMemo } from 'react';
import { getChallenge } from '@/challenges/library';
import { now } from '@/clock';
import { getDay } from '@/rules/days';
import { getRecap } from '@/rules/recap';
import { useStretch } from '@/store/store';
import { type Pace } from '@/store/types';
import { type Recap } from '@/types';
import { getWeekDays, type WeekDay } from './getWeekDays';
import { findAnswer, getWeekName } from './weeks';

export type RecapWeek = Recap & {
  answer: Pace | undefined;
  days: WeekDay[];
  /** Such as "Last week". */
  name: string;
  start: Pace | undefined;
};

/** One week of memories, and how it compares. The week is its Monday. */
export const useRecap = (week: string): RecapWeek => {
  const saved = useStretch(({ entries }) => entries);
  const paces = useStretch((state) => state.paces);
  const name = getWeekName(week, getDay(now()));

  return useMemo(() => {
    const entries = Object.values(saved);

    return {
      ...getRecap({
        entries,
        getCategory: (id) => getChallenge(id)?.category,
        paces,
        week,
      }),
      answer: findAnswer(paces, week),
      days: getWeekDays(entries, week),
      name,
      start: paces.at(0),
    };
  }, [name, paces, saved, week]);
};
