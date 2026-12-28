import { afterEach, describe, expect, it } from '@jest/globals';
import { now, setClockOffset } from '../clock';

describe('clock', () => {
  afterEach(() => {
    setClockOffset(0);
  });

  it('follows the real time with no offset', () => {
    expect.assertions(1);

    expect(Math.abs(now() - Date.now())).toBeLessThan(1000);
  });

  it('moves the time by the offset, forward or back', () => {
    expect.assertions(2);

    const day = 86_400_000;

    setClockOffset(-2 * day);

    expect(Math.abs(now() - (Date.now() - 2 * day))).toBeLessThan(1000);

    setClockOffset(day);

    expect(Math.abs(now() - (Date.now() + day))).toBeLessThan(1000);
  });
});
