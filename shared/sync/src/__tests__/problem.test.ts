import { describe, expect, it } from '@jest/globals';
import { getProblem } from '../problem';

/** The sign-in library's own, for a failing server and for no connection. */
class AuthRetryableFetchError extends Error {
  override name = 'AuthRetryableFetchError';

  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

describe('getProblem', () => {
  it('does not call a failing server offline', () => {
    expect(getProblem(new AuthRetryableFetchError('{}', 503))).toBe('unknown');
  });

  it('knows when there is no connection', () => {
    expect(
      getProblem(new AuthRetryableFetchError('Network request failed', 0)),
    ).toBe('offline');
  });

  it('says when an answer took too long', () => {
    expect(getProblem(new Error('The request timed out'))).toBe('slow');
  });
});
