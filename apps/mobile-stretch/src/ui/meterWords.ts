import { count } from '@/today/count';
import { type Rating } from '@/types';

export const METER = 'Time Expansion Meter, last 7 days';
/** What one step of "Did today feel longer?" is on the meter. */
const STEP = 20;

/** The answers to "Did today feel longer?", about the average of several. */
const feelings: Record<Rating, string> = {
  1: 'flew by',
  2: 'felt a bit shorter than usual',
  3: 'felt as long as usual',
  4: 'felt a bit longer than usual',
  5: 'felt much longer than usual',
};

const describeFeeling = (newDays: number, value?: number): string => {
  if (value === undefined) {
    return 'Say how a day felt to start it';
  }

  const step = Math.min(5, Math.max(1, Math.round(value / STEP))) as Rating;

  return `${newDays === 1 ? 'It' : 'They'} ${feelings[step]}`;
};

const describeChange = (previous?: number, value?: number): string[] => {
  if (previous === undefined || value === undefined) {
    return [];
  }

  if (previous === value) {
    return ['This day kept it where it was'];
  }

  return [
    `${value > previous ? 'Up' : 'Down'} ${Math.abs(value - previous)} with this day`,
  ];
};

/** What the meter says, with what is new first. Days without a challenge are not counted. */
export const describeMeter = ({
  newDays,
  previous,
  value,
}: {
  newDays: number;
  previous?: number;
  value?: number;
}): string[] =>
  newDays === 0
    ? ['Finish a challenge to start it']
    : [
        ...describeChange(previous, value),
        `${count(newDays, 'day')} with something new`,
        describeFeeling(newDays, value),
      ];
