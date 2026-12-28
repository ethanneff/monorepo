import type { Entry } from '../types';
import { addDays } from './days';
import { isFinished } from './entries';

const POINTS_FINISHED = 10;
const POINTS_ANSWERED = 5;
const POINTS_KEPT = 5;
const LEVEL_STEP = 25;
const METER_DAYS = 7;
const UNANSWERED = 3;

export const getPoints = (entry: Entry): number => {
  if (!isFinished(entry)) {
    return 0;
  }

  const answered = entry.longer === undefined ? 0 : POINTS_ANSWERED;
  const kept =
    (entry.note ?? '').trim() === '' && !entry.photo && !entry.photoElsewhere
      ? 0
      : POINTS_KEPT;

  return POINTS_FINISHED + answered + kept;
};

const getLevelStart = (level: number): number =>
  LEVEL_STEP * (level - 1) * level;

export const getLevel = (
  points: number,
): { level: number; next: number; progress: number } => {
  const total = Math.max(0, points);
  let level = 1;

  while (getLevelStart(level + 1) <= total) {
    level += 1;
  }

  const start = getLevelStart(level);
  const next = getLevelStart(level + 1);

  return { level, next, progress: (total - start) / (next - start) };
};

export const getMeter = (entries: Entry[], today: string): number => {
  const finished = entries.filter(isFinished);
  const best = new Map<string, number>();

  for (const entry of finished) {
    const value = (entry.longer ?? UNANSWERED) / 5;

    best.set(entry.day, Math.max(best.get(entry.day) ?? 0, value));
  }

  const last = best.has(today) ? today : addDays(today, -1);
  const days = finished.map((entry) => entry.day).filter((day) => day <= last);

  if (days.length === 0) {
    return 0;
  }

  const [first] = days.sort((a, b) => a.localeCompare(b));
  const window = addDays(last, 1 - METER_DAYS);
  let sum = 0;
  let count = 0;

  for (
    let day = first > window ? first : window;
    day <= last;
    day = addDays(day, 1)
  ) {
    sum += best.get(day) ?? 0;
    count += 1;
  }

  return Math.round((sum / count) * 100);
};
