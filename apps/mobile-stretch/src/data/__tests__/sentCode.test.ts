import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { AppState } from 'react-native';
import { createMMKV } from 'react-native-mmkv';

jest.mock('../../services', () =>
  jest.requireActual('@/testing/accountServices'),
);
jest.mock('../client', () => jest.requireActual('@/testing/accountServices'));

const HOUR = 60 * 60 * 1000;
const disk = createMMKV({ id: 'stretch-sign-in' });
const listen = jest.spyOn(AppState, 'addEventListener');
const { getSentCode } =
  jest.requireActual<typeof import('../account')>('../account');
// Kept here, as the calls are forgotten before each test.
const listeners = listen.mock.calls.map(([, listener]) => listener);

const save = (age: number) => {
  const sent = { email: 'ann@example.com', sentAt: Date.now() - age };

  disk.set('sent-code', JSON.stringify(sent));

  return sent;
};

describe('the address someone asked a code for', () => {
  afterEach(() => {
    disk.clearAll();
  });

  it('stays for the hour that the code is good', () => {
    const sent = save(HOUR - 1000);

    expect(getSentCode()).toStrictEqual(sent);
    expect(disk.getString('sent-code')).toBeDefined();
  });

  it('is wiped after it', () => {
    save(HOUR);

    expect(getSentCode()).toBeUndefined();
    expect(disk.getString('sent-code')).toBeUndefined();
  });

  it('is also wiped when the app comes back to another page', () => {
    save(HOUR);
    for (const listener of listeners) {
      listener('active');
    }

    expect(disk.getString('sent-code')).toBeUndefined();
  });
});
