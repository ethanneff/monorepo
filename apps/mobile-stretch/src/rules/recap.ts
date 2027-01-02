import { addDays } from '@shared/time';
import type { Category, Entry, Rating, Recap } from '../types';
import { isFinished } from './entries';
import { getPoints } from './points';

type Pace = { day: string; pace: Rating };

const compareEntries = (a: Entry, b: Entry): number => {
  const longer = (b.longer ?? 0) - (a.longer ?? 0);

  if (longer !== 0) {
    return longer;
  }

  const points = getPoints(b) - getPoints(a);

  return points === 0 ? a.day.localeCompare(b.day) : points;
};

const getChange = (paces: Pace[], week: string): number | undefined => {
  const [start, ...rest] = [...paces].sort((a, b) =>
    a.day.localeCompare(b.day),
  );
  const end = addDays(week, 6);
  const answered = rest.filter((pace) => pace.day >= week && pace.day <= end);
  const latest = answered.at(-1);

  return latest ? latest.pace - start.pace : undefined;
};

export const getRecap = (input: {
  entries: Entry[];
  getCategory: (challengeId: string) => Category | undefined;
  paces: Pace[];
  week: string;
}): Recap => {
  const { entries, getCategory, paces, week } = input;
  const end = addDays(week, 6);
  const finished = entries.filter(
    (entry) => isFinished(entry) && entry.day >= week && entry.day <= end,
  );
  const categories: Record<Category, number> = {
    adventurous: 0,
    creative: 0,
    mindful: 0,
    reflective: 0,
    social: 0,
  };

  for (const entry of finished) {
    const category = getCategory(entry.challengeId);

    if (category) {
      categories[category] += 1;
    }
  }

  return {
    activeDays: new Set(finished.map((entry) => entry.day)).size,
    bestEntry: [...finished].sort(compareEntries).at(0),
    categories,
    change: getChange(paces, week),
    week,
  };
};
