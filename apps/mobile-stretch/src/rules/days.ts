const pad = (value: number): string => String(value).padStart(2, '0');

const toDay = (date: Date, parts: 'local' | 'utc'): string =>
  parts === 'utc'
    ? `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
    : `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const toUtc = (day: string): Date => {
  const [year, month, date] = day.split('-').map(Number);

  return new Date(Date.UTC(year, month - 1, date));
};

export const getDay = (now: number): string => toDay(new Date(now), 'local');

export const addDays = (day: string, count: number): string => {
  const date = toUtc(day);

  date.setUTCDate(date.getUTCDate() + count);

  return toDay(date, 'utc');
};

export const getWeekStart = (day: string): string =>
  addDays(day, -((toUtc(day).getUTCDay() + 6) % 7));
