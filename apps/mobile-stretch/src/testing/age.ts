import { createMMKV } from 'react-native-mmkv';
import { type AgeAnswer } from '@/age/types';

const disk = createMMKV({ id: 'stretch-testing-age' });

const KEY = 'answer';

/** Opening a link can bring Android to the front again, which asks once more. */
const LINK_MS = 2000;

/** What the made-up store says about someone's age. */
export const setStandInAge = (answer: AgeAnswer): void => {
  disk.set(KEY, JSON.stringify({ answer, setAt: Date.now() }));
};

/**
Answers in place of Apple or Google once a test link has set it. Whoever is kept
out is let in when they check again, as if they had corrected their age.
*/
export const askStandInAge = (): AgeAnswer | undefined => {
  type Saved = { answer: AgeAnswer; setAt: number };
  const text = disk.getString(KEY);

  if (text === undefined) {
    return undefined;
  }

  const { answer, setAt } = JSON.parse(text) as Saved;
  const isKeptOut = answer === 'minor' || answer === 'unverified';

  if (isKeptOut && Date.now() - setAt > LINK_MS) {
    disk.remove(KEY);

    return 'adult';
  }

  return answer;
};
