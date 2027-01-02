import { describe, expect, it } from '@jest/globals';
import { getAccountState } from '../status';

describe('getAccountState', () => {
  it.each([
    [undefined, { id: 'ann' }, 'signedOut'],
    ['ann', undefined, 'signedIn'],
    ['ann', { id: 'ann' }, 'signedIn'],
    ['ann', null, 'ended'],
    ['ann', { id: 'bob' }, 'ended'],
  ] as const)('of %j with %j is %s', (owner, user, state) => {
    expect.assertions(1);
    expect(getAccountState(owner, user)).toBe(state);
  });
});
