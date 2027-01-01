import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { getLocal, getTimeAt, now, setClockOffset } from '../clock';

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

describe('local time', () => {
  it('is what Date says while the phone stays in one time zone', () => {
    const time = new Date(2026, 5, 7, 8, 9).getTime();

    expect(getLocal(time)).toStrictEqual({
      day: '2026-06-07',
      hour: 8,
      minute: 9,
    });
    expect(getTimeAt('2026-06-07', { hour: 8, minute: 9 })).toBe(time);
  });

  it('is the same both ways at every hour of a year', () => {
    const start = new Date(2026, 0, 1).getTime();
    const hours = Array.from({ length: 366 * 24 }, (_, hour) =>
      getLocal(start + hour * 3_600_000),
    );

    expect(
      hours.map(({ day, ...clock }) => getLocal(getTimeAt(day, clock))),
    ).toStrictEqual(hours);
  });

  describe('after a flight', () => {
    type Clock = typeof import('../clock');

    // `Date` in these tests stays in the zone they started in, as it does on a
    // phone, so only the phone's own answer can be the reason for the new time.
    const phone = { timeZone: 'America/Los_Angeles' };
    let clock = {} as Clock;

    const land = (zone: string) => {
      phone.timeZone = zone;
      jest.advanceTimersByTime(1000);
    };

    beforeEach(() => {
      jest.useFakeTimers({ now: Date.parse('2026-12-28T12:00:00Z') });
      phone.timeZone = 'America/Los_Angeles';
      jest.resetModules();
      const { getCalendars: ask } = jest.requireMock<{
        getCalendars: jest.Mock<() => { timeZone: string }[]>;
      }>('expo-localization');

      ask.mockReturnValue([phone]);
      clock = jest.requireActual<Clock>('../clock');
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it.each([
      ['Asia/Tokyo', { day: '2026-12-29', hour: 1, minute: 30 }],
      ['Asia/Kolkata', { day: '2026-12-28', hour: 22, minute: 0 }],
      ['Pacific/Kiritimati', { day: '2026-12-29', hour: 6, minute: 30 }],
      ['Pacific/Honolulu', { day: '2026-12-28', hour: 6, minute: 30 }],
      ['UTC', { day: '2026-12-28', hour: 16, minute: 30 }],
    ])('is that of %s', (zone, local) => {
      const time = Date.parse('2026-12-28T16:30:00Z');

      land(zone);

      expect(clock.getLocal(time)).toStrictEqual(local);
      expect(clock.getTimeAt(local.day, local)).toBe(time);
    });

    it('writes midnight as hour 0 of the new day', () => {
      land('Asia/Tokyo');

      expect(clock.getLocal(Date.parse('2026-12-28T15:00:00Z'))).toStrictEqual({
        day: '2026-12-29',
        hour: 0,
        minute: 0,
      });
    });

    it('is right again back home', () => {
      land('Asia/Tokyo');
      clock.getLocal(Date.now());
      land('America/Los_Angeles');

      expect(clock.getLocal(Date.parse('2026-12-29T07:59:00Z'))).toStrictEqual({
        day: '2026-12-28',
        hour: 23,
        minute: 59,
      });
    });

    it('goes an hour on when the clocks skip the time in spring', () => {
      land('Europe/Berlin');

      expect(clock.getTimeAt('2026-03-29', { hour: 2, minute: 30 })).toBe(
        Date.parse('2026-03-29T01:30:00Z'),
      );
      expect(clock.getTimeAt('2026-03-29', { hour: 9, minute: 0 })).toBe(
        Date.parse('2026-03-29T07:00:00Z'),
      );

      land('America/Los_Angeles');

      expect(clock.getTimeAt('2026-03-08', { hour: 2, minute: 30 })).toBe(
        Date.parse('2026-03-08T10:30:00Z'),
      );
      expect(clock.getTimeAt('2026-03-08', { hour: 3, minute: 30 })).toBe(
        Date.parse('2026-03-08T10:30:00Z'),
      );
    });

    it('falls back to Date for a zone the engine does not know', () => {
      const time = Date.now();
      const before = clock.getLocal(time);

      land('Mars/Olympus');

      expect(clock.getLocal(time)).toStrictEqual(before);
    });
  });
});
