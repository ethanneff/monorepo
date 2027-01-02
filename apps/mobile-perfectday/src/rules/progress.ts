import { addDays } from '@shared/time';
import { type Rows } from '@/types';
import { getDays, getDoneDays } from './blocks';
import { countDays } from './day';
import { getFirstDay } from './misses';

const WEEK = 7;

/** What someone did in seven days: on how many, and how many steps at most. */
export type Span = { days: number; steps: number };

const look = (
  state: Pick<Rows, 'steps' | 'ticks'>,
  from: string,
  to: string,
): Span => {
  const isIn = (day: string): boolean => from <= day && day <= to;
  const steps = new Map<string, number>();

  for (const block of getDays(state).values()) {
    for (const [day, { ticks }] of block) {
      const done = ticks.filter(({ isDone }) => isDone).length;

      steps.set(day, (steps.get(day) ?? 0) + done);
    }
  }

  return {
    days: new Set(getDoneDays(state).filter((day) => isIn(day))).size,
    steps: Math.max(
      0,
      ...Array.from(steps, ([day, count]) => (isIn(day) ? count : 0)),
    ),
  };
};

/** The first week beside the last seven days, once a week has passed. */
export const compareWeeks = (
  state: Pick<Rows, 'blocks' | 'steps' | 'ticks'>,
  today: string,
): undefined | { first: Span; now: Span } => {
  const first = getFirstDay(state);

  return first === undefined || countDays(first, today) < WEEK
    ? undefined
    : {
        first: look(state, first, addDays(first, WEEK - 1)),
        now: look(state, addDays(today, 1 - WEEK), today),
      };
};
