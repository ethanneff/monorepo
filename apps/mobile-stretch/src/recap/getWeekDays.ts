import { addDays } from '@shared/time';
import { getChallenge } from '@/challenges/library';
import { isFinished } from '@/rules/entries';
import { type Category, type Entry, type Rating } from '@/types';

export type WeekDay = {
  category?: Category;
  day: string;
  /** How long someone said it felt. */
  felt?: Rating;
  isDone: boolean;
};

/** Monday to Sunday, each with the challenge someone said felt longest. */
export const getWeekDays = (entries: Entry[], week: string): WeekDay[] =>
  Array.from({ length: 7 }, (_, index) => {
    const day = addDays(week, index);
    const longest = entries
      .filter((entry) => isFinished(entry) && entry.day === day)
      .sort((a, b) => (b.longer ?? 0) - (a.longer ?? 0))
      .at(0);

    return longest
      ? {
          category: getChallenge(longest.challengeId)?.category,
          day,
          ...(longest.longer !== undefined && { felt: longest.longer }),
          isDone: true,
        }
      : { day, isDone: false };
  });
