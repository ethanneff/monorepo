export type Problem =
  'address' | 'blocked' | 'code' | 'offline' | 'slow' | 'unknown' | 'wait';

const read = (error: unknown): Record<string, unknown> =>
  typeof error === 'object' && error !== null ? { ...error } : {};

const networkNames = new Set([
  'AuthRetryableFetchError',
  'FunctionsFetchError',
]);
const networkWords = ['network request failed', 'failed to fetch'];

/** What went wrong with an account, in terms a screen can explain. */
export const getProblem = (error: unknown): Problem => {
  const { code, isOffline, status } = read(error);
  const { message = '', name = '' } = error instanceof Error ? error : {};

  if (name === 'AccessDeniedError') {
    return 'blocked';
  }

  // The sign-in library gives a failing server the same name as no connection.
  if (typeof status === 'number' && status >= 500) {
    return 'unknown';
  }

  if (
    isOffline === true ||
    networkNames.has(name) ||
    networkWords.some((words) => message.toLowerCase().includes(words))
  ) {
    return 'offline';
  }

  if (message.toLowerCase().includes('timed out')) {
    return 'slow';
  }

  if (status === 429) {
    return 'wait';
  }

  if (code === 'otp_expired') {
    return 'code';
  }

  return code === 'email_address_invalid' || code === 'validation_failed'
    ? 'address'
    : 'unknown';
};
