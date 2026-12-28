import { createMMKV } from 'react-native-mmkv';
import { type AgeAnswer } from '@/age/types';

const disk = createMMKV({ id: 'stretch-testing-age' });

const KEY = 'answer';

/** What the made-up store says about someone's age, until it is asked twice. */
export const setStandInAge = (answer: AgeAnswer): void => {
  disk.set(KEY, answer);
};

/**
Answers in place of Apple or Google once a test link has set it. Whoever is kept
out is let in when they check again, as if they had corrected their age.
*/
export const askStandInAge = (): AgeAnswer | undefined => {
  const answer = disk.getString(KEY) as AgeAnswer | undefined;

  disk.remove(KEY);

  if (answer === 'minor' || answer === 'unverified') {
    setStandInAge('adult');
  }

  return answer;
};
