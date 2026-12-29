import { getChallenge } from '@/challenges/library';
import { getVersion } from '@/challenges/version';
import { getWeekStart } from '@/rules/days';
import { type Entry } from '@/types';
import { getAverage, getCertainty, isClear } from './isClear';

export type Comparison = {
  id: 'bolder' | 'note' | 'time' | 'weekend';
  /** Whether the answers support a difference. */
  isClear: boolean;
  /** The one that felt longer, then the other. */
  sides: [Side, Side];
};

export type Side = {
  average: number;
  count: number;
  /** Whether it is the part its comparison is named after, such as the weekend. */
  isNamed: boolean;
};

const FRIDAY = 4;
const SHORT = 5;
/** Fewer on a side say nothing about someone's days. */
const ENOUGH = 6;

const dayOf = (day: string): number =>
  Math.round(
    (Date.parse(day) - Date.parse(getWeekStart(day))) / (24 * 60 * 60 * 1000),
  );

const ids: Comparison['id'][] = ['bolder', 'note', 'time', 'weekend'];

/** Whether a day belongs to the named side, or nothing when that is unknown. */
const tests: Record<Comparison['id'], (entry: Entry) => boolean | undefined> = {
  bolder: ({ challengeId }) => {
    const comfort = getChallenge(challengeId)?.comfort;

    return comfort === undefined ? undefined : comfort > 1;
  },
  note: ({ note = '' }) => note.trim() !== '',
  time: ({ challengeId, easier = false }) => {
    const challenge = getChallenge(challengeId);

    return challenge && getVersion(challenge, easier).minutes > SHORT;
  },
  weekend: ({ day }) => dayOf(day) > FRIDAY,
};

type Scored = Comparison & { certainty: number };

const compare = (
  id: Comparison['id'],
  named: number[],
  other: number[],
): Scored => {
  const certainty = getCertainty(named, other);
  const side = (values: number[]): Side => ({
    average: getAverage(values),
    count: values.length,
    isNamed: values === named,
  });

  return {
    certainty: Math.abs(certainty),
    id,
    isClear: isClear(named, other),
    sides:
      certainty < 0 ? [side(other), side(named)] : [side(named), side(other)],
  };
};

/** What someone's days have in common, the surest difference first. */
export const getComparisons = (answered: Entry[]): Comparison[] => {
  const scored: Scored[] = [];

  for (const id of ids) {
    const collect = (isNamed: boolean): number[] =>
      answered.flatMap((entry) =>
        tests[id](entry) === isNamed ? (entry.longer ?? []) : [],
      );
    const named = collect(true);
    const other = collect(false);

    if (Math.min(named.length, other.length) >= ENOUGH) {
      scored.push(compare(id, named, other));
    }
  }

  return scored
    .sort((a, b) => b.certainty - a.certainty)
    .map(({ id, isClear: isSure, sides }) => ({ id, isClear: isSure, sides }));
};
