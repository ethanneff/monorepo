import { addDays, getWeekStart } from '@shared/time';
import type { Entry } from '../types';
import { isFinished } from './entries';

const RESTS_PER_WEEK = 2;

export type Streak = {
  current: number;
  longest: number;
  restsLeft: number;
  total: number;
};

type Chain = {
  current: number;
  inChain: boolean;
  longest: number;
  missed: Map<string, number>;
  rests: Set<string>;
};

const byDay = (a: string, b: string): number => a.localeCompare(b);

const finishDay = (chain: Chain): void => {
  if (!chain.inChain) {
    chain.inChain = true;
    chain.missed.clear();
  }

  chain.current += 1;
  chain.longest = Math.max(chain.longest, chain.current);
};

const missDay = (chain: Chain, day: string): void => {
  const week = getWeekStart(day);
  const count = (chain.missed.get(week) ?? 0) + 1;

  chain.missed.set(week, count);

  if (count <= RESTS_PER_WEEK) {
    chain.rests.add(day);

    return;
  }

  chain.current = 0;
  chain.inChain = false;
  chain.missed.clear();
};

const walk = (first: string, active: Set<string>, today: string): Chain => {
  const chain: Chain = {
    current: 0,
    inChain: false,
    longest: 0,
    missed: new Map(),
    rests: new Set(),
  };

  for (let day = first; day <= today; day = addDays(day, 1)) {
    if (active.has(day)) {
      finishDay(chain);
    } else if (chain.inChain && day < today) {
      missDay(chain, day);
    }
  }

  return chain;
};

const getDays = (entries: Entry[]): string[] =>
  [...new Set(entries.filter(isFinished).map((entry) => entry.day))].sort(
    byDay,
  );

/** The missed days that kept a run going. The ones that ended it, or came after, are not here. */
export const getRestDays = (entries: Entry[], today: string): Set<string> => {
  const past = getDays(entries).filter((day) => day <= today);

  return past.length > 0
    ? walk(past[0], new Set(past), today).rests
    : new Set();
};

export const getStreak = (entries: Entry[], today: string): Streak => {
  const days = getDays(entries);
  const past = days.filter((day) => day <= today);
  const chain =
    past.length > 0
      ? walk(past[0], new Set(past), today)
      : { current: 0, longest: 0, missed: new Map<string, number>() };
  const current = chain.current + days.length - past.length;

  return {
    current,
    longest: Math.max(chain.longest, current),
    restsLeft: Math.max(
      0,
      RESTS_PER_WEEK - (chain.missed.get(getWeekStart(today)) ?? 0),
    ),
    total: days.length,
  };
};
