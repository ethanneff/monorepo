import { getChallenge } from '@/challenges/library';
import { addDays } from '@/rules/days';
import { isFinished } from '@/rules/entries';
import { type Category, type Entry, type Rating } from '@/types';

export type WeekDay = {
  category?: Category;
  day: string;
  /** How long it felt, or missing when nothing was finished. */
  length?: Rating;
};

const UNANSWERED: Rating = 3;

const getLength = ({ longer = UNANSWERED }: Entry): Rating => longer;

/** Monday to Sunday, each with the challenge that made it feel longest. */
export const getWeekDays = (entries: Entry[], week: string): WeekDay[] =>
  Array.from({ length: 7 }, (_, index) => {
    const day = addDays(week, index);
    const longest = entries
      .filter((entry) => isFinished(entry) && entry.day === day)
      .sort((a, b) => getLength(b) - getLength(a))
      .at(0);

    return longest
      ? {
          category: getChallenge(longest.challengeId)?.category,
          day,
          length: getLength(longest),
        }
      : { day };
  });
