import { type ExtrasOffer } from '@/challenges/pickExtras';
import { type Challenge } from '@/challenges/types';
import { levels } from '@/onboarding/firsts';

export type ExtrasGroup = {
  challenges: Challenge[];
  detail?: string;
  /** Left out for what is new and fits, which needs no explanation. */
  title?: string;
};

/** What there is to pick from, with honest names for what isn't new or as gentle. */
export const getGroups = ({
  again,
  bolder,
  fresh,
}: ExtrasOffer): ExtrasGroup[] => {
  const level = levels.find((item) => item.level === bolder?.comfort)?.title;

  return [
    { challenges: fresh },
    ...(bolder
      ? [
          {
            challenges: bolder.challenges,
            detail: `New to you, and one level up: ${level}.`,
            title: 'A step bolder',
          },
        ]
      : []),
    ...(again
      ? [
          {
            challenges: again.challenges,
            detail: 'You did them a month ago or more.',
            title: again.isFavorite
              ? 'These felt long before'
              : 'Worth doing again',
          },
        ]
      : []),
  ].filter(({ challenges }) => challenges.length > 0);
};
