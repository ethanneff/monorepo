import { count } from '@/today/count';
import { type Rating } from '@/types';

export const METER = 'Time Expansion Meter, last 7 days';
/** Fits beside the ring inside a card on a small phone, as the lines below do. */
export const METER_SHORT = 'Time Expansion Meter, 7 days';
/** What one step of "Did today feel longer?" is on the meter. */
const STEP = 20;

/** The answers to "Did today feel longer?", about the average of several. */
const feelings: Record<Rating, string> = {
  1: 'flew by',
  2: 'felt a bit shorter',
  3: 'felt as long as usual',
  4: 'felt a bit longer',
  5: 'felt much longer',
};

const describeFeeling = (newDays: number, value?: number): string => {
  if (value === undefined) {
    return 'Say how a day felt to start it';
  }

  const step = Math.min(5, Math.max(1, Math.round(value / STEP))) as Rating;

  return `${newDays === 1 ? 'It' : 'They'} ${feelings[step]}`;
};

/**
What the meter says. Days without a challenge are not counted. It never says that
a day moved it: an honest low answer is no loss. Weeks are compared in the recap.
*/
export const describeMeter = ({
  newDays,
  value,
}: {
  newDays: number;
  value?: number;
}): string[] =>
  newDays === 0
    ? ['Do a challenge to start it']
    : [
        `Something new on ${count(newDays, 'day')}`,
        describeFeeling(newDays, value),
      ];
