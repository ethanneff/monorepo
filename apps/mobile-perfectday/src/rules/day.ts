import { addDays, getLocal, getWeekStart } from '@shared/time';
import { type Clock } from '@/types';

/** Brushing your teeth at 1 am still belongs to the evening before. */
export const DAY_STARTS = 3;

const DAY_MINUTES = 24 * 60;

/** The day someone is living in. It ends at 3 am, by the phone's clock. */
export const getAppDay = (now: number): string => {
  const { day, hour } = getLocal(now);

  return hour < DAY_STARTS ? addDays(day, -1) : day;
};

/** Minutes since the day began, at 3 am. */
export const getMinutes = ({ hour, minute }: Clock): number =>
  (hour * 60 + minute - DAY_STARTS * 60 + DAY_MINUTES) % DAY_MINUTES;

export const toClock = (minutes: number): Clock => {
  const total = (minutes + DAY_STARTS * 60 + DAY_MINUTES) % DAY_MINUTES;

  return { hour: Math.floor(total / 60), minute: total % 60 };
};

/** All days from one to another, both included. */
export const listDays = (from: string, to: string): string[] => {
  const days: string[] = [];

  for (let day = from; day <= to; day = addDays(day, 1)) {
    days.push(day);
  }

  return days;
};

export const countDays = (from: string, to: string): number =>
  Math.round((Date.parse(to) - Date.parse(from)) / (DAY_MINUTES * 60_000));

/** From 0 for Monday to 6 for Sunday. */
export const getWeekday = (day: string): number =>
  countDays(getWeekStart(day), day);
