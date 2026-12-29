import { getChallenge } from '@/challenges/library';
import { pickDaily } from '@/challenges/pick';
import { type Challenge } from '@/challenges/types';
import { addDays } from '@/rules/days';
import { getProgress } from '@/store/journey';
import { type StretchState } from '@/store/types';

/**
What can come tomorrow if nothing changes before then, so what Today says about it
is true. It is one challenge, or two of the same kind: the second comes when the
app is opened while there is enough daylight. Ask only once today is done.
*/
export const getTomorrow = (
  state: Pick<StretchState, 'choices' | 'entries' | 'journey' | 'seed'>,
  today: string,
  isPlus: boolean,
): Challenge[] => {
  const { choices, entries, seed } = state;
  const next = getProgress(state, isPlus).challengeId;

  if (next !== undefined) {
    const challenge = getChallenge(next);

    return challenge ? [challenge] : [];
  }

  const pick = (isLight: boolean): Challenge =>
    pickDaily({
      choices,
      entries: Object.values(entries),
      isLight,
      seed,
      today: addDays(today, 1),
    });

  return [...new Set([pick(false), pick(true)])];
};
