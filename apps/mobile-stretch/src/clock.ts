import { getCalendars } from 'expo-localization';

/** What a clock on the wall shows. */
type Clock = { hour: number; minute: number };

const MINUTE = 60_000;
const FRESH_MS = 1000;

const clock = { offset: 0 };

export const now = (): number => Date.now() + clock.offset;

export const setClockOffset = (milliseconds: number): void => {
  clock.offset = milliseconds;
};

const readZone = (): string | undefined => {
  try {
    return getCalendars()[0].timeZone ?? undefined;
  } catch {
    return undefined;
  }
};

// Hermes keeps the time zone the app started in, and nothing in React Native
// tells it about a new one. The phone's own answer does change, so after a
// flight the local time is worked out from that instead.
const zone: { hasMoved: boolean; name?: string; readAt: number } = {
  hasMoved: false,
  name: readZone(),
  readAt: Date.now(),
};

/** The phone's time zone once it is not the one the app started in. */
const getNewZone = (): string | undefined => {
  if (Math.abs(Date.now() - zone.readAt) >= FRESH_MS) {
    const name = readZone();

    zone.readAt = Date.now();

    if (name !== undefined && name !== zone.name) {
      // Back in the first zone, `Date` can still hold times of the other one.
      zone.hasMoved = true;
      zone.name = name;
    }
  }

  return zone.hasMoved ? zone.name : undefined;
};

const formats = new Map<string, Intl.DateTimeFormat>();

const getFormat = (timeZone: string): Intl.DateTimeFormat => {
  const format =
    formats.get(timeZone) ??
    new Intl.DateTimeFormat('en-US', {
      day: 'numeric',
      hour: 'numeric',
      hour12: false,
      minute: 'numeric',
      month: 'numeric',
      timeZone,
      year: 'numeric',
    });

  formats.set(timeZone, format);

  return format;
};

const getShiftIn = (time: number, timeZone: string): number => {
  const { day, hour, minute, month, year } = Object.fromEntries(
    getFormat(timeZone)
      .formatToParts(time)
      .map(({ type, value }) => [type, Number(value)]),
  );
  // Midnight can be written as 24.
  const local = Date.UTC(year, month - 1, day, hour % 24, minute);

  return local - Math.floor(time / MINUTE) * MINUTE;
};

/** How far the clocks here are ahead of UTC at a time. */
const getShift = (time: number): number => {
  const timeZone = getNewZone();

  if (timeZone !== undefined) {
    try {
      const shift = getShiftIn(time, timeZone);

      if (Number.isFinite(shift)) {
        return shift;
      }
    } catch {
      // A zone this engine does not know. Its own time is the best there is.
    }
  }

  return -new Date(time).getTimezoneOffset() * MINUTE;
};

/** The day and the time that clocks here show, also right after a flight. */
export const getLocal = (time: number): Clock & { day: string } => {
  const local = new Date(time + getShift(time));

  return {
    day: local.toISOString().slice(0, 10),
    hour: local.getUTCHours(),
    minute: local.getUTCMinutes(),
  };
};

/**
When clocks here show this. A time that is skipped in spring comes an hour later.
*/
export const getTimeAt = (day: string, { hour, minute }: Clock): number => {
  const local = Date.parse(day) + (hour * 60 + minute) * MINUTE;
  const first = local - getShift(local);
  const second = local - getShift(first);

  return local - getShift(second) === second ? second : Math.max(first, second);
};
