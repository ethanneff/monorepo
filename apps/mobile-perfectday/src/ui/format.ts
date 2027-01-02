import { type Evidence, type Need } from '@/library/blocks';
import { toClock } from '@/rules/day';
import { type Mood } from '@/rules/mood';
import { type Clock } from '@/types';

/** "9:30 pm". On the hour it is only "6 pm". */
export const formatClock = ({ hour, minute }: Clock): string => {
  const shown = hour % 12 === 0 ? 12 : hour % 12;
  const minutes = minute === 0 ? '' : `:${String(minute).padStart(2, '0')}`;

  return `${shown}${minutes} ${hour < 12 ? 'am' : 'pm'}`;
};

export const formatMinutes = (minutes: number): string =>
  formatClock(toClock(minutes));

const show = (day: string, options: Intl.DateTimeFormatOptions): string =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    ...options,
    timeZone: 'UTC',
  });

export const formatDay = (day: string): string =>
  show(day, { day: 'numeric', month: 'long' });

export const formatWeekday = (day: string): string =>
  show(day, { weekday: 'long' });

/** "1 step", "2 steps". */
export const count = (number: number, word: string): string =>
  `${number} ${word}${number === 1 ? '' : 's'}`;

export const evidenceTexts: Record<Evidence, string> = {
  comfort: 'Comfort',
  early: 'Early evidence',
  good: 'Good evidence',
  strong: 'Strong evidence',
};

const needs: Record<Need, string> = {
  play: 'wants to play',
  wash: 'wants a wash',
  water: 'is thirsty',
};

/** What the pet says by its mood, such as "Sunny is thirsty". */
export const sayMood = (name: string, mood: Mood, need: Need): string => {
  const texts: Record<Mood, string> = {
    calm: `${name} feels better`,
    happy: `${name} feels great`,
    need: `${name} ${needs[need]}`,
    sad: 'Welcome back',
  };

  return texts[mood];
};
