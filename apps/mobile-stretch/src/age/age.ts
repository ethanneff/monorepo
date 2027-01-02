import { now } from '@shared/time';
import { createMMKV } from 'react-native-mmkv';
import { create } from 'zustand';
import { services } from '@/services';
import { askStore } from './askStore';
import { type AgeAnswer } from './types';

type State = { answer?: AgeAnswer; isAsking: boolean };

/** Utah lets an app ask again once a year, and nothing asks for more. */
const YEAR = 365 * 24 * 60 * 60 * 1000;

const KEY = 'passedAt';

/** Holds only when the check was passed. The age itself is never saved. */
const disk = createMMKV({ id: 'stretch-age' });

// Metro leaves out a `require` that can never run, but only when the check is
// written out here in full. `pnpm check:bundle` proves it.
const testAge =
  __DEV__ || process.env.EXPO_PUBLIC_ENVIRONMENT === 'staging'
    ? (require('@/testing/age') as typeof import('@/testing/age'))
    : undefined;

/** The person said no, or their phone can't ask now. Nothing is broken. */
const ordinary = new Set([
  '-11',
  '-9',
  '-8',
  '-7',
  '-6',
  '-5',
  '-4',
  '-3',
  '-2',
  '-1',
  'ERR_AGE_RANGE_NOT_AVAILABLE',
  'ERR_AGE_RANGE_TASK_CANCELLED',
  'ERR_AGE_RANGE_USER_DECLINED',
]);

const isOrdinary = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  ordinary.has(String(error.code));

export const useAge = create<State>()(() => ({ isAsking: false }));

/** Whether Oddquest stays closed until the store says otherwise. */
export const isKeptOut = (
  answer: AgeAnswer | undefined,
): answer is 'minor' | 'unverified' =>
  answer === 'minor' || answer === 'unverified';

const hasPassedLately = (): boolean => {
  const passedAt = disk.getString(KEY);

  return passedAt !== undefined && Math.abs(now() - Number(passedAt)) < YEAR;
};

const ask = async (): Promise<AgeAnswer> => {
  try {
    return testAge?.askStandInAge() ?? (await askStore());
  } catch (error) {
    if (!isOrdinary(error)) {
      services.errors.capture(error);
    }

    return 'unknown';
  }
};

export const forgetAge = (): void => {
  disk.remove(KEY);
};

/**
Checks the person's age where the law makes apps do that, at most once a year
after it was passed. Never rejects. Without an answer nobody new is kept out,
but someone who was kept out can't get in by going offline.
*/
export const refreshAge = async (): Promise<void> => {
  if (useAge.getState().isAsking || hasPassedLately()) {
    return;
  }

  useAge.setState({ isAsking: true });

  const answer = await ask();

  if (answer === 'adult') {
    disk.set(KEY, String(now()));
  }

  useAge.setState(({ answer: before }) => ({
    answer: answer === 'unknown' && isKeptOut(before) ? before : answer,
    isAsking: false,
  }));
};
