import { lengthWords } from '@/insights/words';
import { type WeekDay } from './getWeek';
import { weekdays } from './weekdays';

const states: Partial<Record<WeekDay['state'], string>> = {
  done: 'finished',
  missed: 'nothing new',
  open: 'still open',
  rest: 'rest day',
  today: 'today, still open',
};

const describeDay = ({ felt, state }: WeekDay, name: string): string => {
  if (felt !== undefined) {
    return `${name} ${lengthWords[felt].toLowerCase()}.`;
  }

  const words = states[state];

  return words === undefined ? '' : `${name}, ${words}.`;
};

/** The marks of a week in words, for a screen reader. Days to come are left out. */
export const describeDays = (days: WeekDay[]): string =>
  days
    .map((day, index) => describeDay(day, weekdays[index]))
    .filter((words) => words !== '')
    .join(' ');
