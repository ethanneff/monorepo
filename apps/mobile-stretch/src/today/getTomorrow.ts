import { getChallenge } from '@/challenges/library';
import { pickDaily } from '@/challenges/pick';
import { type Challenge } from '@/challenges/types';
import { addDays } from '@/rules/days';
import { getProgress } from '@/store/journey';
import { type StretchState } from '@/store/types';

/**
The challenge that comes tomorrow if nothing changes before then, so what Today
says about it is true. Ask only once today is done.
*/
export const getTomorrow = (
  state: Pick<StretchState, 'choices' | 'entries' | 'journey' | 'seed'>,
  today: string,
  isPlus: boolean,
): Challenge | undefined => {
  const { choices, entries, seed } = state;
  const next = getProgress(state, isPlus).challengeId;

  return next === undefined
    ? pickDaily({
        choices,
        entries: Object.values(entries),
        seed,
        today: addDays(today, 1),
      })
    : getChallenge(next);
};
