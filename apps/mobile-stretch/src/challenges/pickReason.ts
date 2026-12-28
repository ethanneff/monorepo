import { type Category } from '@/types';
import { getChallenge } from './library';
import { pickDaily } from './pick';
import { type Input } from './pickOrder';
import { getWeights } from './pickWeights';

/**
Why today's challenge is this one: its category was `rated` as longer than the
others, or another category was `swapped` away lately and would have come.
*/
export type PickReason = { category: Category; kind: 'rated' | 'swapped' };

/**
Picks again without the ratings, and without the earlier swaps. There is only a
reason when that gives another category, and none for a challenge that was not
picked from these choices, such as a journey's.
*/
export const getPickReason = ({
  challengeId,
  ...input
}: Input & { challengeId: string }): PickReason | undefined => {
  const { choices, entries, today } = input;
  const category = getChallenge(challengeId)?.category;

  if (category === undefined || pickDaily(input).id !== challengeId) {
    return undefined;
  }

  const history = entries.filter(({ day }) => day < today);
  const unrated = pickDaily({
    ...input,
    entries: entries.map((entry) => ({ ...entry, longer: undefined })),
  });

  if (
    unrated.category !== category &&
    getWeights(choices, history, today).isLiked(category)
  ) {
    return { category, kind: 'rated' };
  }

  const unswapped = pickDaily({
    ...input,
    entries: entries.filter(
      ({ day, status }) => day === today || status !== 'swapped',
    ),
  });

  return unswapped.category !== category &&
    getWeights(choices, history, today).isSwapped(unswapped.category)
    ? { category: unswapped.category, kind: 'swapped' }
    : undefined;
};
