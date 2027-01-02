import { getProblem, type Problem } from '@shared/sync';
import { OtherAccountError } from '@/data/otherAccountError';

const texts: Record<Problem, string> = {
  address: 'This email address doesn’t work. Check it for typos.',
  blocked: 'This account can’t use Best Day Yet.',
  code: 'This code is wrong or too old. Check it, or ask for a new one.',
  offline: 'No connection. Try again once you’re online.',
  slow: 'That took too long. Try again.',
  unknown: 'Something went wrong. Try again in a moment.',
  wait: 'Too many tries. Wait a minute, then try again.',
};

/** What went wrong, in words that say what to do. */
export const explain = (error: unknown): string =>
  error instanceof OtherAccountError
    ? 'This phone holds the days of another account. Sign in with that one, or delete everything here first.'
    : texts[getProblem(error)];
