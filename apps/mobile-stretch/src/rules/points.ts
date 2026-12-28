import type { Entry } from '../types';
import { isFinished } from './entries';

const POINTS_FINISHED = 10;
const POINTS_ANSWERED = 5;
const POINTS_KEPT = 5;
const LEVEL_STEP = 25;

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
