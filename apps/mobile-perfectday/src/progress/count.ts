import { addDays } from '@shared/time';
import { getDoneDays } from '@/rules/blocks';
import { listDays } from '@/rules/day';
import { getWeekdays } from '@/rules/pace';
import { type Block, type Rows, type Step } from '@/types';

const WINDOW = 28;

type Source = Pick<Rows, 'steps' | 'ticks'>;

/** Four weeks of days. Today is only in it once the block is done. */
const listSpan = (
  state: Source,
  { id, startedOn }: Block,
  today: string,
): string[] => {
  const isOver = getDoneDays(state, id).at(-1) === today;
  const to = isOver ? today : addDays(today, -1);
  const from = addDays(to, 1 - WINDOW);

  return listDays(startedOn > from ? startedOn : from, to);
};

/** On how many of the days it was meant for a block was done, in four weeks. */
export const countBlock = (
  state: Source,
  block: Block,
  today: string,
): { done: number; of: number } => {
  const days = listSpan(state, block, today);
  const weekdays = getWeekdays(block.id);
  const of = weekdays
    ? Math.round((days.length * weekdays.length) / 7)
    : days.length;
  const done = getDoneDays(state, block.id).filter((day) =>
    days.includes(day),
  ).length;

  return { done: Math.min(done, of), of };
};

/** On how many days a step was ticked, in the same four weeks. */
export const countStep = (
  state: Pick<Rows, 'blocks'> & Source,
  step: Step,
  today: string,
): number =>
  listSpan(state, state.blocks[step.blockId], today).filter((day) => {
    const key = `${day} ${step.id}`;

    return Object.hasOwn(state.ticks, key) && state.ticks[key].isDone;
  }).length;
