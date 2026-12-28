import { getLocal } from '../clock';

const pad = (value: number): string => String(value).padStart(2, '0');

const toDay = (date: Date): string =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

const toUtc = (day: string): Date => {
  const [year, month, date] = day.split('-').map(Number);

  return new Date(Date.UTC(year, month - 1, date));
};

/** The day it is here at a time. */
export const getDay = (now: number): string => getLocal(now).day;

export const addDays = (day: string, count: number): string => {
  const date = toUtc(day);

  date.setUTCDate(date.getUTCDate() + count);

  return toDay(date);
};

export const getWeekStart = (day: string): string =>
  addDays(day, -((toUtc(day).getUTCDay() + 6) % 7));
