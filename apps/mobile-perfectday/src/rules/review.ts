import { addDays, getLocal, getWeekStart } from '@shared/time';
import { type Block, type Choice, type Rows, type Step } from '@/types';
import { getBlocks, getDays, getSteps } from './blocks';
import { countDays, getAppDay, getWeekday, listDays } from './day';
import { getFirstDay } from './misses';
import { getWeekdays } from './pace';
import { canAdd } from './ramp';

const OPENS_AT = 17;
const SUNDAY = 6;
const WEDNESDAY = 2;
const LEAST_DAYS = 5;
/** A block may be left out on two days, as with the free skips. */
const SPARE = 2;
const OFTEN = 4;
const MOST_LOOKS = 3;

export type BlockReview = {
  block: Block;
  /** What the app suggests, best first. */
  changes: { choice: Choice; step?: Step }[];
  days: number;
  done: number;
  kind: 'look' | 'well';
  /** The days each step in use was ticked, in order. */
  steps: { count: number; step: Step }[];
  /** The step that was left out on most days the block was begun. */
  stop?: Step;
};

type Source = Pick<Rows, 'blocks' | 'reviews' | 'steps' | 'ticks'>;

/** Whether anything was ticked that week. An empty one has nothing to show. */
const hasBegun = (state: Source, week: string): boolean =>
  getBlocks(state).some(({ id }) =>
    listDays(week, addDays(week, SUNDAY)).some(
      (day) => getDays(state).get(id)?.get(day)?.isStarted === true,
    ),
  );

/** The week to look back on now: from Sunday at 5 pm until Wednesday. */
export const getReviewWeek = (
  state: Source,
  now: number,
): string | undefined => {
  const today = getAppDay(now);
  const weekday = getWeekday(today);
  const { day, hour } = getLocal(now);
  const monday = getWeekStart(today);
  const isSundayEvening =
    weekday === SUNDAY && (hour >= OPENS_AT || day > today);

  if (!isSundayEvening && weekday > WEDNESDAY) {
    return undefined;
  }

  const week = isSundayEvening ? monday : addDays(monday, -7);
  const first = getFirstDay(state);
  const isWaiting =
    first !== undefined &&
    hasBegun(state, week) &&
    countDays(first, addDays(week, SUNDAY)) + 1 >= LEAST_DAYS &&
    (!Object.hasOwn(state.reviews, week) ||
      state.reviews[week].finishedAt === undefined);

  return isWaiting ? week : undefined;
};

const suggest = ({
  hasExtra,
  isRare,
  stop,
}: {
  hasExtra: boolean;
  isRare: boolean;
  stop?: Step;
}): BlockReview['changes'] => {
  if (stop) {
    return [
      { choice: 'move_step_first', step: stop },
      { choice: 'remove_step', step: stop },
      { choice: 'change_start' },
    ];
  }

  return isRare
    ? [
        { choice: 'change_start' },
        ...(hasExtra ? [{ choice: 'core_only' as const }] : []),
      ]
    : [];
};

const look = (state: Source, block: Block, week: string): BlockReview => {
  const sunday = addDays(week, SUNDAY);
  const all = getDays(state).get(block.id);
  const days = listDays(
    block.startedOn > week ? block.startedOn : week,
    sunday,
  );
  const began = days
    .map((day) => all?.get(day))
    .filter((day) => day?.isStarted === true);
  const done = began.filter((day) => day?.isDone === true).length;
  const weekdays = getWeekdays(block.id);
  // One that is for certain days may be done on any other, so only the number counts.
  const wanted = weekdays
    ? days.filter((day) => weekdays.includes(getWeekday(day))).length
    : days.length;
  const counts = getSteps(state, block.id).map((step) => {
    const rows = began.flatMap(
      (day) => day?.ticks.filter(({ stepId }) => stepId === step.id) ?? [],
    );

    return {
      count: rows.filter(({ isDone }) => isDone).length,
      missed: rows.filter(({ isDone }) => !isDone).length,
      step,
    };
  });
  const stop = counts.find(({ missed }) => missed >= OFTEN)?.step;
  const isRare = weekdays ? wanted > 0 && done === 0 : done < wanted - SPARE;

  return {
    block,
    changes: suggest({
      hasExtra: counts.some(({ step }) => !step.isCore),
      isRare,
      stop,
    }),
    days: wanted,
    done: Math.min(done, wanted),
    kind: (stop ?? isRare) ? 'look' : 'well',
    steps: counts.map(({ count, step }) => ({ count, step })),
    stop,
  };
};

/**
How each block went in a week. At most three get suggestions, the weakest ones. At most one that runs well gets a new step offered, if this week's is left.
*/
export const getWeekReview = (
  state: Source & { addedOn?: string },
  week: string,
  today: string,
): BlockReview[] => {
  const all = getBlocks(state)
    .filter(({ startedOn }) => startedOn <= addDays(week, SUNDAY - 1))
    .map((block) => look(state, block, week))
    .filter(({ days }) => days > 0);
  const weakest = new Set(
    all
      .filter(({ kind }) => kind === 'look')
      .sort((a, b) => a.done / a.days - b.done / b.days)
      .slice(0, MOST_LOOKS)
      .map(({ block }) => block.id),
  );
  const next = canAdd(state.addedOn, today)
    ? all
        .filter(({ kind }) => kind === 'well')
        .map(({ block }) => getSteps(state, block.id, 'waiting').at(0))
        .find((step) => step !== undefined)
    : undefined;

  return all.map((review) => {
    if (review.kind === 'look' && !weakest.has(review.block.id)) {
      return { ...review, changes: [], stop: undefined };
    }

    return next?.blockId === review.block.id
      ? { ...review, changes: [{ choice: 'add_step', step: next }] }
      : review;
  });
};
