import { getLocal, getTimeAt } from '@/clock';
import { addDays } from '@/rules/days';
import { isFinished } from '@/rules/entries';
import { count } from '@/today/count';
import { type Entry } from '@/types';
import { joinWords } from './joinWords';

export type TrialGains = {
  /** Days with something new. */
  days: number;
  extras: number;
  journeyDays: number;
  memories: number;
};

/** As long as the trial that both stores sell. */
const TRIAL_DAYS = 14;

/** What someone did in a trial that ends or ended at this time. */
export const getTrialGains = (entries: Entry[], endsAt: number): TrialGains => {
  const { day: end, ...clock } = getLocal(endsAt);
  const start = getTimeAt(addDays(end, -TRIAL_DAYS), clock);
  const done = entries.filter(
    (entry) => isFinished(entry) && (entry.finishedAt ?? 0) >= start,
  );
  const countFrom = (from: Entry['source']): number =>
    done.filter(({ source }) => source === from).length;

  return {
    days: new Set(done.map(({ day }) => day)).size,
    extras: countFrom('extra'),
    journeyDays: countFrom('journey'),
    memories: done.length,
  };
};

/** "11 days, 14 memories, 3 extras, and 5 journey days", or nothing yet. */
export const describeGains = ({
  days,
  extras,
  journeyDays,
  memories,
}: TrialGains): string | undefined => {
  const parts = [
    { number: days, text: count(days, 'day') },
    {
      number: memories,
      text: memories === 1 ? '1 memory' : `${memories} memories`,
    },
    { number: extras, text: count(extras, 'extra') },
    { number: journeyDays, text: count(journeyDays, 'journey day') },
  ]
    .filter(({ number }) => number > 0)
    .map(({ text }) => text);

  return parts.length === 0 ? undefined : joinWords(parts, 'and');
};
